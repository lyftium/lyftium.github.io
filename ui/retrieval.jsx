import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import results from './scifact.json';

const methods = {bm25:'BM25', tfidf_char_word:'TF-IDF', hybrid_rrf:'Hybrid fusion', dense_minilm:'MiniLM'};
const metrics = {
  ndcg_at_10:['Rank relevant passages first', 'nDCG@10', 'Higher scores reward putting relevant evidence near the top.'],
  recall_at_10:['Collect relevant evidence', 'Recall@10', 'The share of relevant passages retrieved in the first ten results, averaged over queries.'],
  recall_at_1:['Return a single passage', 'Recall@1', 'Only the first result counts toward recall.'],
};
const rows = [...results.lexical, results.dense];
function Retrieval() {
  const [goal,setGoal] = useState('ndcg_at_10');
  const ranked = [...rows].sort((a,b) => b[goal]-a[goal]);
  const [,name,description] = metrics[goal];
  return <>
    <label htmlFor="ranking">Objective</label>
    <select id="ranking" value={goal} onChange={e=>setGoal(e.target.value)}>
      {Object.keys(metrics).map(k=><option key={k} value={k}>{metrics[k][0]}</option>)}
    </select>
    <p>{description}</p>
    <ol aria-label={name}>
      {ranked.map(row=><li key={row.retriever}>
        <span>{methods[row.retriever]}</span>
        <span className="rail" aria-hidden="true"><span style={{width:row[goal]*100+'%'}}/></span>
        <b>{row[goal].toFixed(4)}</b>
      </li>)}
    </ol>
    <output aria-live="polite">{methods[ranked[0].retriever]} led on {name} by {(ranked[0][goal]-ranked[1][goal]).toFixed(4)} over {methods[ranked[1].retriever]}.</output>
  </>;
}
createRoot(document.getElementById('retrieval')).render(<Retrieval/>);
