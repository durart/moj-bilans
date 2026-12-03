import { RECIPE_DRAFTS } from '../data/recipe-book-pilot.mjs';
import assert from 'node:assert/strict';
assert.equal(RECIPE_DRAFTS.length,1006);
assert.ok(RECIPE_DRAFTS.every(r=>!Object.hasOwn(r,'photo')),'Raw catalog must not contain photo metadata');
import {catalog} from '../domain/recipe-book.mjs';
const reviewed=catalog.filter(r=>r.provenance?.review==='verified').length;
const categories=Object.fromEntries(['breakfast','lunch','dinner'].map(c=>[c,catalog.filter(r=>r.category===c).length]));
console.log(JSON.stringify({recipes:catalog.length,reviewed,required:1006,categories},null,2));
if(catalog.length!==1006||reviewed!==1006||categories.breakfast!==306||categories.lunch!==400||categories.dinner!==300)process.exitCode=1;
