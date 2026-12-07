import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeReply, ratingBand, reviews } from './reviews.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cases = JSON.parse(fs.readFileSync(path.join(root, 'evaluation', 'questions.json'), 'utf8'));
const qualityCases = JSON.parse(fs.readFileSync(path.join(root, 'evaluation', 'theme_quality_cases.json'), 'utf8'));

export function runEvaluation() {
  const exactResults = cases.map((item) => {
    let actual;
    switch (item.kind) {
      case 'sample_size': actual = reviews.length; break;
      case 'rating_count': actual = reviews.filter((review) => review.rating === Number(item.target)).length; break;
      case 'rating_mean': actual = Number((reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length).toFixed(2)); break;
      case 'theme_count': actual = reviews.filter((review) => review.themes.includes(item.target)).length; break;
      case 'sentiment_count': actual = reviews.filter((review) => ratingBand(review.rating) === item.target).length; break;
      case 'source_exists': actual = reviews.some((review) => review.id === item.target); break;
      default: throw new Error(`Unsupported evaluation type: ${item.kind}`);
    }
    return { id: item.id, question: item.question, expected: item.expected, actual, pass: actual === item.expected };
  });
  const correct = exactResults.filter((item) => item.pass).length;
  const themes = [...new Set(reviews.flatMap((review) => review.themes))];
  let truePositives = 0;
  let predictedTotal = 0;
  let expectedTotal = 0;
  const perTheme = Object.fromEntries(themes.map((theme) => {
    let tp = 0, fp = 0, fn = 0;
    for (const item of qualityCases) {
      const gold = item.expectedThemes.includes(theme);
      const predicted = reviews.find((review) => review.id === item.sourceId)?.themes.includes(theme) ?? false;
      if (gold && predicted) tp += 1;
      else if (predicted) fp += 1;
      else if (gold) fn += 1;
    }
    const precision = tp + fp ? tp / (tp + fp) : 0;
    const recall = tp + fn ? tp / (tp + fn) : 0;
    const f1 = precision + recall ? 2 * precision * recall / (precision + recall) : 0;
    truePositives += tp;
    predictedTotal += tp + fp;
    expectedTotal += tp + fn;
    return [theme, { truePositive: tp, falsePositive: fp, falseNegative: fn, precision: Number(precision.toFixed(3)), recall: Number(recall.toFixed(3)), f1: Number(f1.toFixed(3)) }];
  }));
  const exactMatches = qualityCases.map((item) => {
    const found = reviews.find((review) => review.id === item.sourceId);
    const predictedThemes = found?.themes ?? [];
    const expected = [...item.expectedThemes].sort();
    const predicted = [...predictedThemes].sort();
    return { id: item.id, sourceId: item.sourceId, reason: item.reason, expectedThemes: expected, predictedThemes: predicted, pass: JSON.stringify(expected) === JSON.stringify(predicted) };
  });
  const microPrecision = predictedTotal ? truePositives / predictedTotal : 0;
  const microRecall = expectedTotal ? truePositives / expectedTotal : 0;
  const microF1 = microPrecision + microRecall ? 2 * microPrecision * microRecall / (microPrecision + microRecall) : 0;
  const replyResults = reviews.map((review) => {
    const text = makeReply(review);
    const issues = [];
    if (!/^Thank you\b/i.test(text)) issues.push('missing courteous opening');
    if (/\b(guarantee|refund|compensate|will fix|will resolve|have resolved|will make sure)\b/i.test(text)) issues.push('contains a promise or remedy claim');
    return { sourceId: review.id, pass: issues.length === 0, issues };
  });
  const exactCorrect = exactResults.filter((item) => item.pass).length;
  const exactCheckSummary = { total: exactResults.length, correct: exactCorrect, incorrect: exactResults.length - exactCorrect, accuracy: Number((exactCorrect / exactResults.length).toFixed(4)), results: exactResults };
  const exactThemeMatches = exactMatches.filter((item) => item.pass).length;
  const safeReplies = replyResults.filter((item) => item.pass).length;
  return {
    dataset: '100-row seed-42 sample',
    annotation: 'AI-assisted, single-annotator development references. These same 30 examples were used to refine the rules; they are not an independent or held-out benchmark.',
    themeQuality: {
      total: qualityCases.length,
      exactMatches: exactThemeMatches,
      exactMatchRate: Number((exactThemeMatches / qualityCases.length).toFixed(4)),
      microPrecision: Number(microPrecision.toFixed(4)),
      microRecall: Number(microRecall.toFixed(4)),
      microF1: Number(microF1.toFixed(4)),
      perTheme,
      results: exactMatches,
    },
    replyPolicy: { total: replyResults.length, passed: safeReplies, failed: replyResults.length - safeReplies, checks: ['courteous opening', 'no explicit promise or remedy claim'], results: replyResults },
    exactChecks: { ...exactCheckSummary, method: 'Exact sample counts, rating bands, rating average, and source-ID existence.' },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = runEvaluation();
  fs.writeFileSync(path.join(root, 'evaluation', 'results.json'), `${JSON.stringify(result, null, 2)}\n`);
  console.log(`Theme benchmark: ${result.themeQuality.total} cases · micro precision ${Math.round(result.themeQuality.microPrecision * 100)}% · recall ${Math.round(result.themeQuality.microRecall * 100)}% · F1 ${Math.round(result.themeQuality.microF1 * 100)}% · exact match ${result.themeQuality.exactMatches}/${result.themeQuality.total}`);
  console.log(`Numeric checks: ${result.exactChecks.correct}/${result.exactChecks.total} passed`);
  console.log(`Draft policy checks: ${result.replyPolicy.passed}/${result.replyPolicy.total} passed`);
  console.log('Saved evaluation/results.json');
  if (result.exactChecks.incorrect || result.replyPolicy.failed) process.exitCode = 1;
}
