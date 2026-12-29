import express from 'express';
import { pool } from '../config/db.js';
const router=express.Router();
router.get('/books',async(req,res,next)=>{try{const r=await pool.query(`SELECT b.id,b.title,b.author,b.year,g.name AS genre FROM books b JOIN genres g ON g.id=b.genre_id ORDER BY b.title`);res.json(r.rows);}catch(e){next(e);}});
router.get('/genres',async(req,res,next)=>{try{const r=await pool.query('SELECT id,name FROM genres ORDER BY name');res.json(r.rows);}catch(e){next(e);}});
export default router;
