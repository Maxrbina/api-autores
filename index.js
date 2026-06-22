const express = require('express');
const pool = require('./db');
const app = express();

// Para que Express entienda JSON
app.use(express.json());

// Para permitir peticiones desde Angular
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE');
  res.header('Access-Control-Allow-Headers', 'Content-Type');
  next();
});

// Hola mundo
app.get('/hola-mundo', (req, res) => {
  res.send('Hello World! - API Autores')
})

/*
CREATE TABLE autores (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  nacionalidad VARCHAR(100)
);
*/

// --- RUTAS ---

// 1. OBTENER TODOS LOS AUTORES
app.get('/autores', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM autores');
    res.json(resultado.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. OBTENER UN AUTOR POR ID
app.get('/autores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const resultado = await pool.query('SELECT * FROM autores WHERE id = $1', [id]);
    if (resultado.rows.length === 0)
      return res.status(404).json({ error: 'Autor no encontrado' });
    res.json(resultado.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. CREAR UN AUTOR
app.post('/autores', async (req, res) => {
  try {
    const { nombre, nacionalidad } = req.body;
    const nuevoAutor = await pool.query(
      'INSERT INTO autores (nombre, nacionalidad) VALUES ($1, $2) RETURNING *',
      [nombre, nacionalidad]
    );
    res.status(201).json(nuevoAutor.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. ELIMINAR UN AUTOR
app.delete('/autores/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM autores WHERE id = $1', [id]);
    res.json({ mensaje: 'Autor eliminado correctamente' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. ACTUALIZAR UN AUTOR DE MANERA TOTAL
app.put('/autores/:id', async (req, res) => {
  const { id } = req.params;
  const { nombre, nacionalidad } = req.body;
  try {
    const query = 'UPDATE autores SET nombre = $1, nacionalidad = $2 WHERE id = $3 RETURNING *';
    const resultado = await pool.query(query, [nombre, nacionalidad, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Autor no encontrado' });
    }
    res.json({ mensaje: 'Actualizado con éxito', autor: resultado.rows[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. ACTUALIZAR UN AUTOR DE MANERA PARCIAL
app.patch('/autores/:id', async (req, res) => {
  const { id } = req.params;
  const campos = req.body;
  if (Object.keys(campos).length === 0) {
    return res.status(400).json({ error: 'No se enviaron campos para actualizar' });
  }
  try {
    const llaves = Object.keys(campos);
    const valores = Object.values(campos);
    const setQuery = llaves
      .map((llave, index) => `${llave} = $${index + 1}`)
      .join(', ');
    const query = `UPDATE autores SET ${setQuery} WHERE id = $${llaves.length + 1} RETURNING *`;
    const resultado = await pool.query(query, [...valores, id]);
    if (resultado.rows.length === 0) {
      return res.status(404).json({ error: 'Autor no encontrado' });
    }
    res.json({
      mensaje: 'Campo(s) actualizado(s) con éxito',
      autor: resultado.rows[0]
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, () => {
  console.log(`API Autores corriendo en http://localhost:${PORT}`);
});
