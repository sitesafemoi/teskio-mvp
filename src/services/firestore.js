// Skills: siempre en localStorage; Firestore además, si VITE_USE_FIREBASE="true".
import mockSkills from '../data/mockSkills.json'
import { newId, normalizeSkill } from './extractor.js'
import { MOCK_MODE } from './llm.js'

const env = import.meta.env
const STORAGE_KEY = 'teskio.panel'
const DELETED_KEY = 'teskio.deleted'
const COLLECTION = 'skills'
const TIMEOUT_MS = 6000

const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  appId: env.VITE_FIREBASE_APP_ID,
}
const useFirebase =
  env.VITE_USE_FIREBASE === 'true' &&
  !MOCK_MODE &&
  Object.values(firebaseConfig).every(Boolean)

let remoteFailed = false
/** true si las Skills solo se están guardando en este navegador. */
export const isLocalMode = () => !useFirebase || remoteFailed

let firebasePromise
function getFirebase() {
  firebasePromise ??= Promise.all([import('firebase/app'), import('firebase/firestore')]).then(
    ([{ initializeApp }, fs]) => ({ fs, db: fs.getFirestore(initializeApp(firebaseConfig)) }),
  )
  return firebasePromise
}

// Firestore sin red puede quedarse esperando indefinidamente.
const withTimeout = (promise) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('Firestore timeout')), TIMEOUT_MS)),
  ])

/** Ejecuta una operación remota sin romper la app si falla. */
async function remote(operation) {
  if (!useFirebase) return null
  try {
    const { fs, db } = await getFirebase()
    const result = await withTimeout(operation(fs, db))
    remoteFailed = false
    return { result }
  } catch (error) {
    remoteFailed = true
    console.warn('Firestore no disponible, uso datos locales:', error.message)
    return null
  }
}

// Copia en memoria por si el navegador bloquea localStorage.
const memory = new Map()

function read(key) {
  if (memory.has(key)) return memory.get(key)
  try {
    const data = JSON.parse(localStorage.getItem(key))
    return Array.isArray(data) ? data : null
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    memory.delete(key)
  } catch (error) {
    memory.set(key, value)
    console.warn('localStorage no disponible:', error.message)
  }
}

const mergeById = (...lists) =>
  [...new Map(lists.flat().map((skill) => [skill.id, skill])).values()]

// La primera vez el panel arranca con las Skills de ejemplo.
const readLocal = () => (read(STORAGE_KEY) ?? mockSkills).map(normalizeSkill)
const readDeleted = () => read(DELETED_KEY) ?? []
const unmarkDeleted = (ids) => write(DELETED_KEY, readDeleted().filter((id) => !ids.includes(id)))

export async function getSkills() {
  const response = await remote((fs, db) => fs.getDocs(fs.collection(db, COLLECTION)))
  const cloud = response?.result.docs.map((doc) => normalizeSkill({ ...doc.data(), id: doc.id })) ?? []
  const deleted = new Set(readDeleted())
  return mergeById(readLocal(), cloud).filter((skill) => !deleted.has(skill.id))
}

/** Devuelve { skill, storage: 'firestore' | 'local' } */
export async function saveSkill(input) {
  const skill = normalizeSkill(input)
  unmarkDeleted([skill.id])
  write(STORAGE_KEY, mergeById(readLocal(), [skill]))
  const saved = await remote((fs, db) => fs.setDoc(fs.doc(db, COLLECTION, skill.id), skill))
  return { skill, storage: saved ? 'firestore' : 'local' }
}

export async function deleteSkill(id) {
  write(STORAGE_KEY, readLocal().filter((skill) => skill.id !== id))
  // Marca el borrado para que no reaparezca si Firestore no responde.
  write(DELETED_KEY, [...new Set([...readDeleted(), id])])
  await remote((fs, db) => fs.deleteDoc(fs.doc(db, COLLECTION, id)))
}

/** Devuelve { skill, storage } de la copia, o null si el id no existe. */
export async function duplicateSkill(id) {
  const original = (await getSkills()).find((skill) => skill.id === id)
  if (!original) return null
  return saveSkill({ ...original, id: newId(), name: `${original.name} (copia)` })
}

/** Restaura las Skills de ejemplo sin tocar las del usuario. No usa red. */
export function seedDemo() {
  const demo = mockSkills.map(normalizeSkill)
  unmarkDeleted(demo.map((skill) => skill.id))
  const merged = mergeById(readLocal(), demo)
  write(STORAGE_KEY, merged)
  return merged
}
