import * as repo from '../repositories/marginalia.js';
export async function list(req,res){res.json(await repo.list(req.query));}
export async function detail(req,res){res.json(await repo.detail(req.params.id));}
export async function create(req,res){res.status(201).json(await repo.create(req.body));}
export async function update(req,res){res.json(await repo.update(req.params.id,req.body,req.method==='PATCH'));}
export async function remove(req,res){await repo.remove(req.params.id);res.status(204).end();}
