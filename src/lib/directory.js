// directory.js - direktori kunci publik sederhana (disimpan di localStorage browser)

const STORAGE_KEY = 'ttd-key-directory'

export function loadDirectory() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? []
  } catch {
    return []
  }
}

export function publishKey(owner, publicJwk) {
  const list = loadDirectory()
  list.push({
    id: crypto.randomUUID(),
    owner,
    publicJwk,
    publishedAt: new Date().toISOString(),
  })
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  return list
}