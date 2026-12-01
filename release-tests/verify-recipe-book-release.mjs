import './migrate-recipe-text-only.mjs';
import {catalog} from '../domain/recipe-book.mjs';
if(process.argv.includes('--check')){};
const reviewed=catalog.filter(r=>r.provenance?.review==='verified').length;
const categories=Object.fromEntries(['breakfast','lunch','dinner'].map(c=>[c,catalog.filter(r=>r.category===c).length]));
console.log(JSON.stringify({recipes:catalog.length,reviewed,required:1000,categories},null,2));
if(catalog.length!==1000||reviewed!==1000||categories.breakfast!==300||categories.lunch!==400||categories.dinner!==300)process.exitCode=1;
