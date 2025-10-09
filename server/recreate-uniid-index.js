#!/usr/bin/env node
import dotenv from 'dotenv';
dotenv.config();
import mongoose from 'mongoose';

async function run(){
  const uri = process.env.MONGO_URI || 'mongodb://localhost:27017/test';
  console.log('Connecting to', uri);
  await mongoose.connect(uri, { useNewUrlParser: true, useUnifiedTopology: true });
  const coll = mongoose.connection.collection('users');
  try {
    const indexes = await coll.indexes();
    console.log('Existing indexes:', indexes.map(i=>({name:i.name, key:i.key, sparse:i.sparse}))); 
  } catch (err) { console.error('Unable to list indexes:', err.message); }

  // Optionally remove documents with uniId === null by unsetting the field. Set UNSET_NULL=true to enable.
  const unsetNull = process.env.UNSET_NULL === 'true';
  if (unsetNull) {
    const res = await coll.updateMany({ uniId: null }, { $unset: { uniId: '' } });
    console.log('Unset uniId on documents with uniId:null, modifiedCount=', res.modifiedCount);
  } else {
    console.log('UNSET_NULL not set, skipping unsetting uniId=null documents. If you have documents with uniId:null they will still conflict with a non-sparse unique index.');
  }

  // Try dropping the existing uniId_1 index if present
  try {
    await coll.dropIndex('uniId_1');
    console.log('Dropped existing index uniId_1');
  } catch (err) {
    console.log('Could not drop uniId_1 (it may not exist or error):', err.message);
  }

  // Recreate a unique sparse index on uniId
  try {
    await coll.createIndex({ uniId: 1 }, { unique: true, sparse: true });
    console.log('Created unique sparse index on uniId');
  } catch (err) {
    console.error('Failed to create index:', err.message);
  }

  await mongoose.disconnect();
}

run().catch(err=>{ console.error(err); process.exit(1); });
