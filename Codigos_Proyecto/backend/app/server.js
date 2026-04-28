// Backend básico con Express para login
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');

// Usuarios simulados (de BD.sql)
const users = [
  {
    email: 'juan.perez@ulsa.edu.ni',
    password: '1234', // Solo para demo, en producción usar hash
    nombre: 'Juan Perez',
    rol: 'Responsable'
  },
  {
    email: 'ismael.cortez@ulsa.edu.ni',
    password: '1234',
    nombre: 'Alejandro Ismael Cortez Zapata',
    rol: 'Estudiante'
  }
];

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.post('/api/register', (req, res) => {
  const { nombre, email, password, rol, specialPassword } = req.body;
  if (!nombre || !email || !password || !rol) {
    return res.status(400).json({ success: false, message: 'Todos los campos son requeridos' });
  }
  if (!email.endsWith('@ulsa.edu.ni')) {
    return res.status(400).json({ success: false, message: 'El correo debe ser institucional (@ulsa.edu.ni)' });
  }
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({ success: false, message: 'El correo ya está registrado' });
  }
  // Validación para roles avanzados
  if (rol === 'Administrador' || rol === 'Decano') {
    const correctSpecialPassword = 'ulsaadmin2024';
    if (specialPassword !== correctSpecialPassword) {
      return res.status(400).json({ success: false, message: 'Contraseña especial incorrecta para rol avanzado' });
    }
  }
  users.push({ email, password, nombre, rol });
  res.json({ success: true, message: 'Usuario registrado exitosamente' });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Backend corriendo en http://localhost:${PORT}`);
});
