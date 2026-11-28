const articles={...require('./reader-supplement-go-v19.5.cjs').articles,...require('./reader-supplement-backend-v19.5.cjs').articles,...require('./reader-supplement-agent-v19.5.cjs').articles};
function applySupplementArticles(book){
 const units=book.chapters.flatMap(c=>c.supplements).filter(unit=>!unit.sqlVideoPart);
 if(units.length!==65||Object.keys(articles).length!==65)throw Error('expected 65 non-video supplements');
 for(const unit of units){
  const article=articles[unit.id];if(!article)throw Error('missing supplement article '+unit.id);
  if(article.sections.length<2||article.sections.length>3||article.verification.length<2)throw Error('incomplete article '+unit.id);
  unit.engineeringArticle=JSON.parse(JSON.stringify(article));
 }
}
module.exports={articles,applySupplementArticles};
