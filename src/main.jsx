import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import './ai.css';

const THEME_ICONS = {
  'Staff & service': '✳', 'Room & cleanliness': '⌂', 'Location & access': '⌖',
  'Food & breakfast': '◒', 'Value & booking': '↗', 'Facilities & amenities': '◇', 'General experience': '◌',
};
const STOP = new Set('the and for with this that was were have has had our you your from they them there their about would could should very hotel hotels stay stayed room rooms staff service location not but all one two just been when what then really also much some into got did its are is it in on at to of a an we i as be by or if so my me us good great nice excellent wonderful time night day place property recommend enjoyed experience'.split(' '));

function topTerms(reviews, limit = 4) {
  const count = new Map();
  reviews.forEach(({ text }) => (text.toLowerCase().match(/[a-z]{3,}/g) || []).forEach((word) => {
    if (!STOP.has(word)) count.set(word, (count.get(word) || 0) + 1);
  }));
  return [...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([word]) => word);
}

function Stars({ rating, small = false }) {
  return <span className={`stars ${small ? 'stars-small' : ''}`} aria-label={`${rating} out of 5 stars`}>{'★'.repeat(rating)}<span>{'★'.repeat(5 - rating)}</span></span>;
}

function Metric({ label, value, note, icon }) {
  return <article className="metric-card"><div className="metric-top"><span>{label}</span><span className="metric-icon">{icon}</span></div><strong>{value}</strong><small>{note}</small></article>;
}

function App() {
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [rating, setRating] = useState('all');
  const [theme, setTheme] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [drafts, setDrafts] = useState({});
  const [approved, setApproved] = useState({});
  const [page, setPage] = useState('Overview');
  const [toast, setToast] = useState('');
  const [aiConfigured, setAiConfigured] = useState(false);
  const [shareConsent, setShareConsent] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState(null);

  useEffect(() => {
    Promise.all([fetch('/api/summary').then((res) => { if (!res.ok) throw Error('Could not connect to the local Node API.'); return res.json(); }), fetch('/api/evaluation').then((res) => res.json()), fetch('/api/health').then((res) => res.json())])
      .then(([stats, evalData, health]) => { setSummary(stats); setEvaluation(evalData); setAiConfigured(health.aiConfigured); setLoading(false); })
      .catch(() => { setError('The review service is not responding. Start the Node server, then refresh this page.'); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!summary) return;
    const params = new URLSearchParams();
    if (rating !== 'all') params.set('rating', rating);
    if (theme !== 'all') params.set('theme', theme);
    if (query.trim()) params.set('search', query.trim());
    fetch(`/api/reviews?${params}`).then((res) => res.json()).then((data) => {
      setReviews(data.reviews);
      setSelectedId((current) => data.reviews.some((item) => item.id === current) ? current : (data.reviews[0]?.id || ''));
    }).catch(() => setError('Could not load the filtered reviews.'));
  }, [summary, rating, theme, query]);

  const selected = reviews.find((item) => item.id === selectedId);
  const currentDraft = selected ? (drafts[selected.id] ?? selected.replyDraft) : '';
  const themes = summary ? Object.entries(summary.themeCounts).sort((a, b) => b[1] - a[1]) : [];
  const distributionMax = summary ? Math.max(...Object.values(summary.ratingCounts), 1) : 1;

  useEffect(() => { setShareConsent(false); setAiError(''); setAiAnalysis(null); }, [selectedId]);

  async function approveDraft() {
    if (!selected) return;
    setApproved((state) => ({ ...state, [selected.id]: true }));
    setToast('Approved for copying · nothing was published');
    window.setTimeout(() => setToast(''), 3200);
  }
  async function copyDraft() {
    if (!selected || !approved[selected.id]) return;
    try { await navigator.clipboard.writeText(currentDraft); setToast('Approved reply copied to clipboard'); }
    catch { setToast('Clipboard access is unavailable in this browser'); }
    window.setTimeout(() => setToast(''), 3200);
  }

  async function analyzeSelectedReview() {
    if (!selected || !shareConsent || !aiConfigured) return;
    setAiBusy(true); setAiError(''); setAiAnalysis(null);
    try {
      const response = await fetch(`/api/reviews/${encodeURIComponent(selected.id)}/ai-analysis`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ consent: true }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'AI analysis could not be completed.');
      setAiAnalysis(data.analysis);
      setDrafts((state) => ({ ...state, [selected.id]: data.analysis.replyDraft }));
      setApproved((state) => ({ ...state, [selected.id]: false }));
    } catch (requestError) { setAiError(requestError.message); }
    finally { setAiBusy(false); }
  }

  if (loading) return <div className="boot-screen"><div className="brand-mark">S</div><p>Preparing your review desk…</p></div>;
  if (error && !summary) return <div className="boot-screen"><div className="error-box"><strong>Staywise couldn’t connect</strong><p>{error}</p><code>npm run dev</code></div></div>;

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#overview" onClick={() => setPage('Overview')}><span className="brand-mark">S</span><span>staywise<small>REVIEW INTELLIGENCE</small></span></a>
      <div className="workspace-label">WORKSPACE</div>
      <nav className="main-nav" aria-label="Main navigation">
        {[['Overview','⌂'], ['Evaluation','◷']].map(([name, icon]) => <button key={name} className={page === name ? 'nav-item active' : 'nav-item'} onClick={() => setPage(name)}><span>{icon}</span>{name}{name === 'Evaluation' && <i className="nav-count">30</i>}</button>)}
      </nav>
      <div className="sidebar-rule" />
      <div className="sidebar-label">REVIEW FILTERS</div>
      <label className="filter-label" htmlFor="rating-filter">Star rating</label>
      <select id="rating-filter" value={rating} onChange={(event) => setRating(event.target.value)}>
        <option value="all">All ratings</option>{[5,4,3,2,1].map((value) => <option key={value} value={value}>{'★'.repeat(value)} · {value} stars</option>)}
      </select>
      <label className="filter-label" htmlFor="theme-filter">Guest theme</label>
      <select id="theme-filter" value={theme} onChange={(event) => setTheme(event.target.value)}><option value="all">All themes</option>{themes.map(([name]) => <option key={name} value={name}>{name}</option>)}</select>
      <div className="sidebar-bottom"><div className="local-badge"><span className="status-dot" />{aiConfigured ? 'LOCAL BY DEFAULT' : 'LOCAL & PRIVATE'}</div><p>Reviews stay local unless you choose the optional AI action for one selected review. Nothing is published.</p><div className="dataset-tag">TRIPADVISOR SAMPLE <b>· 100</b></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumb"><span>Workspace</span><b>/</b><strong>{page}</strong></div><div className="topbar-right"><span className="live-dot" />Local dataset connected <span className="avatar">SW</span></div></header>
      {error && <div className="inline-error">{error}</div>}
      {page === 'Overview' ? <>
        <section className="welcome-row"><div><div className="overline"><span className="sparkle">✳</span> GUEST VOICE · HOTEL INSIGHTS</div><h1>Listen closer.<br /><em>Respond with care.</em></h1><p className="intro">A thoughtful view of what guests are saying, grounded in real reviews and designed for human-led responses.</p><div className="hero-note"><span className="note-icon">✧</span><span><b>Evidence before answers</b><small>Each theme connects directly to the guest feedback behind it.</small></span></div></div>
          <div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-center"><span>✳</span></div><div className="art-card art-card-top"><span className="art-star">★★★★★</span><small>“A lovely stay”</small></div><div className="art-card art-card-bottom"><span className="art-mini-dot"/><small>Guest experience</small><b>Worth listening to</b></div><span className="art-spark spark-a">✦</span><span className="art-spark spark-b">✧</span></div>
        </section>
        <section className="metrics-grid" aria-label="Review summary">
          <Metric label="Reviews in view" value={reviews.length} note="From the reproducible sample" icon="▤" />
          <Metric label="Average rating" value={`${summary.average.toFixed(2)} / 5`} note="Guest-provided star rating" icon="★" />
          <Metric label="Positive reviews" value={`${summary.total ? Math.round(summary.positive / summary.total * 100) : 0}%`} note={`${summary.positive} reviews rated 4 or 5`} icon="↗" />
          <Metric label="Themes tracked" value={Object.keys(summary.themeCounts).length} note="A review may mention several" icon="◈" />
        </section>

        <div className="content-grid">
          <section className="panel themes-panel"><div className="panel-heading"><div><div className="section-overline">01 / WHAT GUESTS MENTION</div><h2>Patterns in the feedback</h2></div><button className="text-button" onClick={() => { setTheme('all'); document.getElementById('themes-list')?.scrollIntoView({ behavior: 'smooth' }); }}>View all <span>↗</span></button></div>
            <div className="rating-overview"><div><span className="rating-number">{summary.average.toFixed(1)}</span><span className="rating-stars">★★★★★</span><small>Based on {summary.total} sampled reviews</small></div><div className="distribution">{[5,4,3,2,1].map((value) => <div className="distribution-row" key={value}><span>{value}</span><div className="bar-track"><i style={{ width: `${summary.ratingCounts[value] / distributionMax * 100}%` }} /></div><small>{summary.ratingCounts[value]}</small></div>)}</div></div>
            <div className="theme-list" id="themes-list">{themes.map(([name, count]) => {
              const inTheme = reviews.filter((review) => review.themes.includes(name));
              const words = topTerms(inTheme);
              const active = theme === name;
              return <button className={`theme-row ${active ? 'theme-active' : ''}`} key={name} onClick={() => setTheme(active ? 'all' : name)}><span className="theme-icon">{THEME_ICONS[name] || '◌'}</span><span className="theme-copy"><b>{name}</b><small>{words.length ? words.join('  ·  ') : 'guest feedback'}</small></span><span className="theme-count">{count}<small>reviews</small></span><span className="row-chevron">›</span></button>;
            })}</div>
            <p className="multi-note"><span>ⓘ</span> A review can mention more than one theme, so theme counts may overlap.</p>
          </section>

          <section className="panel response-panel"><div className="panel-heading"><div><div className="section-overline">02 / RESPONSE STUDIO</div><h2>Thoughtful, human-led replies</h2></div><span className="draft-pill"><i/> DRAFT MODE</span></div>
            <p className="panel-subtitle">Choose a review to prepare a courteous response. Nothing is sent from here.</p>
            <div className="search-box"><span>⌕</span><input aria-label="Search reviews" placeholder="Search reviews or source IDs" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
            <label className="select-caption" htmlFor="review-picker">SOURCE REVIEW <span>{reviews.length} MATCHING</span></label>
            <select id="review-picker" className="review-picker" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>{reviews.map((item) => <option key={item.id} value={item.id}>{item.id} · {'★'.repeat(item.rating)} · {item.text.slice(0, 54).replace(/\s+/g, ' ')}…</option>)}</select>
            {selected ? <>
              <article className="quote-card"><div className="quote-meta"><span className="source-id"><span className="quote-mark">“</span> {selected.id}</span><Stars rating={selected.rating} small /></div><p>{selected.text.length > 560 ? `${selected.text.slice(0, 560)}…` : selected.text}</p><div className="quote-tags">{selected.themes.map((item) => <span key={item}>{item}</span>)}</div></article>
              <div className="ai-analysis-box"><div className="ai-box-title"><span>OPTIONAL · EVIDENCE-CHECKED ANALYSIS</span><span className="prompt-version">PROMPT V1</span></div><p>Analyze this one review with Gemini. The server checks that every evidence quote appears exactly in the source before showing results.</p>
                <label className="consent-row"><input type="checkbox" checked={shareConsent} disabled={!aiConfigured || aiBusy} onChange={(event) => setShareConsent(event.target.checked)} /><span>I understand this review text and rating will be sent to Google Gemini for this analysis.</span></label>
                <button className="ai-analyze-button" disabled={!aiConfigured || !shareConsent || aiBusy} onClick={analyzeSelectedReview}>{aiBusy ? 'Analyzing selected review…' : aiConfigured ? 'Analyze this review with Gemini' : 'AI not configured · local mode available'}</button>
                {!aiConfigured && <small className="ai-help">To enable, copy <code>.env.example</code> to <code>.env</code> and add your Gemini API key. Never commit the key.</small>}
                {aiError && <div className="ai-error" role="alert">{aiError}</div>}
                {aiAnalysis && <div className="ai-result"><b>AI summary</b><p>{aiAnalysis.summary}</p><div className="quote-tags">{aiAnalysis.themes.map((item) => <span key={item}>{item}</span>)}</div><b>Source-verified evidence</b>{aiAnalysis.evidence.map((item, index) => <blockquote key={index}><span>✓ VERIFIED</span> “{item.quote}”</blockquote>)}<small>Reply draft added below for editing · no approval or publishing happened.</small></div>}
              </div>
              <div className="reply-heading"><span>RESPONSE DRAFT</span><span className="editable-label">✎ EDITABLE</span></div>
              <textarea className="reply-editor" aria-label="Edit response draft" value={currentDraft} onChange={(event) => { setDrafts((state) => ({ ...state, [selected.id]: event.target.value })); setApproved((state) => ({ ...state, [selected.id]: false })); }} />
              <div className="approval-banner"><span className="approval-icon">♧</span><span><b>Human approval required</b><small>Review and edit before approving. No reply is published.</small></span><span className="approval-lock">⌑</span></div>
              <div className="action-row">{approved[selected.id] ? <button className="approve-button approved-button" onClick={copyDraft}><span>✓</span> Approved · copy reply</button> : <button className="approve-button" onClick={approveDraft}><span>✓</span> Approve this draft</button>}<span className="action-caption">Approval stays in this session</span></div>
            </> : <div className="empty-state"><span>⌕</span><b>No reviews match</b><small>Try clearing a filter or changing your search.</small></div>}
          </section>
        </div>

        <section className="evidence-section"><div className="evidence-heading"><div><div className="section-overline">03 / TRACEABLE SOURCE MATERIAL</div><h2>Review evidence</h2></div><span className="evidence-count">{reviews.length} source reviews</span></div><div className="table-wrap"><table><thead><tr><th>SOURCE</th><th>RATING</th><th>THEMES</th><th>GUEST REVIEW</th></tr></thead><tbody>{reviews.slice(0, 8).map((item) => <tr key={item.id} onClick={() => setSelectedId(item.id)}><td><button className="table-source">{item.id} ↗</button></td><td><Stars rating={item.rating} small /></td><td><div className="table-tags">{item.themes.slice(0, 2).map((itemTheme) => <span key={itemTheme}>{itemTheme}</span>)}</div></td><td className="table-review">{item.text.replace(/\s+/g, ' ').slice(0, 148)}{item.text.length > 148 ? '…' : ''}</td></tr>)}</tbody></table>{reviews.length === 0 && <div className="table-empty">No source reviews match the current filters.</div>}</div><div className="table-footnote">Showing up to 8 matches · Source IDs map to original CSV row numbers</div></section>
      </> : <EvaluationPage evaluation={evaluation} />}
      <footer className="footer"><span><b>staywise</b> · Evidence first, human approved</span><span>LOCAL BY DEFAULT · SOURCE-LINKED</span></footer>
    </main>
    {toast && <div className="toast"><span>✓</span>{toast}</div>}
  </div>;
}

function EvaluationPage({ evaluation }) {
  if (!evaluation) return <div className="page-content"><h1>Evaluation</h1><p>Loading saved evaluation results…</p></div>;
  const quality = evaluation.themeQuality;
  return <div className="page-content"><div className="page-overline">QUALITY · MEASURED ON THE INCLUDED SAMPLE</div><h1>Measure what matters.</h1><p className="page-lede">Check theme assignments against review-level reference labels, inspect the misses, and verify that response drafts follow the courtesy policy.</p>
    <div className="eval-score"><div><small>CURATED DEVELOPMENT SET</small><strong>{quality.total}<span> review cases</span></strong><p>These examples were used while refining the keyword rules.</p></div><div className="score-ring"><span>{quality.exactMatches}<small>/{quality.total} exact</small></span></div></div>
    <div className="eval-metric-grid"><article><small>DEV PRECISION</small><b>{Math.round(quality.microPrecision * 100)}%</b><span>Agreement on assigned themes</span></article><article><small>DEV RECALL</small><b>{Math.round(quality.microRecall * 100)}%</b><span>Agreement on reference themes</span></article><article><small>DEV MICRO F1</small><b>{Math.round(quality.microF1 * 100)}%</b><span>Development-set score only</span></article><article><small>DRAFT POLICY</small><b>{evaluation.replyPolicy.passed}/{evaluation.replyPolicy.total}</b><span>Mechanical courtesy checks</span></article></div>
    <div className="eval-disclaimer"><b>Not independent accuracy</b><p>The 30 AI-assisted reference labels use one annotator, and the same examples informed rule refinement. The score is optimistic, has not been independently checked, and is not a claim about other hotels. A separate sample labeled by a second reviewer would be needed for a stronger evaluation.</p></div>
    <div className="evidence-heading eval-list-heading"><div><div className="section-overline">30 REVIEW-LEVEL CASES</div><h2>Rule output beside the reference</h2></div><span className="evidence-count">{quality.total} cases</span></div>
    <div className="eval-table quality-table"><div className="eval-table-head"><span>SOURCE · REFERENCE RATIONALE</span><span>EXPECTED THEMES</span><span>RULE OUTPUT</span><span>RESULT</span></div>{quality.results.map((item) => <div className="eval-table-row" key={item.id}><span className="quality-reason"><b>{item.id} · {item.sourceId}</b><small>{item.reason}</small></span><span className="quality-tags">{item.expectedThemes.map((name) => <i key={name}>{name}</i>)}</span><span className="quality-tags">{item.predictedThemes.map((name) => <i key={name} className={item.expectedThemes.includes(name) ? '' : 'tag-extra'}>{name}</i>)}</span><i className={item.pass ? 'pass-pill' : 'fail-pill'}>{item.pass ? '✓ Exact' : 'Review'}</i></div>)}</div>
    <div className="evidence-heading eval-list-heading"><div><div className="section-overline">PER-THEME BREAKDOWN</div><h2>Development-set agreement by theme</h2></div></div>
    <div className="eval-table theme-metrics"><div className="eval-table-head"><span>THEME</span><span>PRECISION</span><span>RECALL</span><span>F1</span></div>{Object.entries(quality.perTheme).map(([name, stats]) => <div className="eval-table-row" key={name}><span>{name}</span><code>{Math.round(stats.precision * 100)}%</code><code>{Math.round(stats.recall * 100)}%</code><code>{Math.round(stats.f1 * 100)}%</code></div>)}</div>
    <div className="eval-disclaimer"><b>Reply policy and human approval</b><p>{evaluation.replyPolicy.passed}/{evaluation.replyPolicy.total} generated drafts passed mechanical checks for a courteous opening and no explicit promises or remedy claims. This does not judge tone nuance. Drafts remain unpublished; a person must approve them in the app.</p></div>
    <div className="command-card"><div><b>Reproduce locally</b><small>Recomputes the theme benchmark, draft-policy checks, and data checks.</small></div><code>npm run evaluate</code></div>
  </div>;
}

createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
