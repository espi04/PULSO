const DB = 'pulso-v1';
let opened;
function database() {
  if (!opened) opened = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('exercises', { keyPath: 'id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => { opened = null; reject(req.error); };
  });
  return opened;
}
async function transact(mode, operation) {
  const db = await database();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('exercises', mode);
    const request = operation(tx.objectStore('exercises'));
    let value;
    request.onsuccess = () => { value = request.result; };
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(request.error || tx.error || Error('No se pudo guardar el ejercicio.'));
    tx.onabort = () => reject(tx.error || Error('No se pudo guardar el ejercicio.'));
  });
}
export const loadExercises = () => transact('readonly', s => s.getAll());
export const saveExercise = exercise => transact('readwrite', s => s.put(exercise));
export const deleteExercise = id => transact('readwrite', s => s.delete(id));
