import multer from "multer";

// Almacenamiento en memoria: mantiene el archivo en un buffer accesible vía req.file.buffer
const upload = multer({ storage: multer.memoryStorage() });

// Middleware para subir un solo archivo bajo el campo "file"
export const singleFileUpload = upload.single("file");

// También exportamos la instancia por si se necesita en otras rutas (p.ej. .array(), etc.)
export default upload; 