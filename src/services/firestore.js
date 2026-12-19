// Skills: siempre en localStorage; Firestore además, si VITE_USE_FIREBASE=true.
import mockSkills from '../data/mockSkills.json'
import { normalizeSkill } from './extractor.js'
import { MOCK_MODE } from './llm.js'

const env = import.meta.env
const STORAGE_KEY = 'teskio.skills'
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

function readLocal() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY))
    return Array.isArray(data) ? data : []
  } catch {
    return []
  }
}

const mergeById = (...lists) =>
  [...new Map(lists.flat().map((skill) => [skill.id, skill])).values()]

export async function getSkills() {
  let remote = []
  if (useFirebase) {
    try {
      const { fs, db } = await getFirebase()
      const snapshot = await withTimeout(fs.getDocs(fs.collection(db, COLLECTION)))
      remote = snapshot.docs.map((doc) => normalizeSkill({ ...doc.data(), id: doc.id }))
    } catch (error) {
      console.warn('Firestore no disponible, uso datos locales:', error.message)
    }
  }
  return mergeById(mockSkills, readLocal(), remote)
}

/** Devuelve { skill, storage: 'firestore' | 'local' | 'memory' } */
export async function saveSkill(input) {
  const skill = normalizeSkill(input)
  let storage = 'memory'
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(mergeById(readLocal(), [skill])))
    storage = 'local'
  } catch (error) {
    console.warn('localStorage no disponible:', error.message)
  }
  if (useFirebase) {
    try {
      const { fs, db } = await getFirebase()
      await withTimeout(fs.setDoc(fs.doc(db, COLLECTION, skill.id), skill))
      storage = 'firestore'
    } catch (error) {
      console.warn('No se guardó en Firestore:', error.message)
    }
  }
  return { skill, storage }
}
