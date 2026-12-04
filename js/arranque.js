/* Lo único que pide index.html. Pide cada pieza con ?v=<versión>: al subir la versión, el navegador baja todas otra vez. Las piezas no se importan entre sí: las trae `cargar`. */
import { VERSION } from './version.js?v=0.3.0';

const piezas = {};
export function cargar(ruta) {
  if (!piezas[ruta]) piezas[ruta] = import(new URL('../' + ruta + '?v=' + VERSION, import.meta.url).href);
  return piezas[ruta];
}

const soporte = await cargar('js/soporte-cargar.js');
soporte.iniciar(window, VERSION);
const { iniciar } = await cargar('js/main.js');
iniciar({ cargar: cargar, version: VERSION, documento: document });
