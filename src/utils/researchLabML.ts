export interface ConfusionMatrix {
  tp: number;
  tn: number;
  fp: number;
  fn: number;
}

export function confusionMatrix(actual: number[], predicted: number[]): ConfusionMatrix {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] === 1 && predicted[i] === 1) tp++;
    else if (actual[i] === 0 && predicted[i] === 0) tn++;
    else if (actual[i] === 0 && predicted[i] === 1) fp++;
    else fn++;
  }
  return { tp, tn, fp, fn };
}

export interface ClassificationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
}

export function classificationMetrics({ tp, tn, fp, fn }: ConfusionMatrix): ClassificationMetrics {
  const total = tp + tn + fp + fn || 1;
  const accuracy = (tp + tn) / total;
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);
  return { accuracy, precision, recall, f1 };
}

export interface RegressionMetrics {
  mae: number;
  mse: number;
  rmse: number;
  r2: number;
}

export function regressionMetrics(actual: number[], predicted: number[]): RegressionMetrics {
  const n = actual.length;
  const mean = actual.reduce((s, v) => s + v, 0) / n;
  let sumAbs = 0, sumSq = 0, ssRes = 0, ssTot = 0;
  for (let i = 0; i < n; i++) {
    const error = actual[i] - predicted[i];
    sumAbs += Math.abs(error);
    sumSq += error * error;
    ssRes += error * error;
    ssTot += (actual[i] - mean) ** 2;
  }
  return { mae: sumAbs / n, mse: sumSq / n, rmse: Math.sqrt(sumSq / n), r2: ssTot === 0 ? 1 : 1 - ssRes / ssTot };
}

export interface Point2D {
  x: number;
  y: number;
}

export interface KMeansResult {
  assignments: number[];
  centroids: Point2D[];
}

export function kmeans2D(points: Point2D[], k: number, iterations = 20): KMeansResult {
  if (points.length < k) throw new Error('É preciso ter mais pontos do que clusters (k).');

  let centroids: Point2D[] = points.slice(0, k).map((p) => ({ ...p }));
  let assignments: number[] = new Array(points.length).fill(0);

  for (let iter = 0; iter < iterations; iter++) {
    assignments = points.map((point) => {
      let bestIndex = 0;
      let bestDist = Infinity;
      centroids.forEach((centroid, idx) => {
        const dist = (point.x - centroid.x) ** 2 + (point.y - centroid.y) ** 2;
        if (dist < bestDist) { bestDist = dist; bestIndex = idx; }
      });
      return bestIndex;
    });

    centroids = centroids.map((centroid, idx) => {
      const cluster = points.filter((_, i) => assignments[i] === idx);
      if (cluster.length === 0) return centroid;
      return {
        x: cluster.reduce((s, p) => s + p.x, 0) / cluster.length,
        y: cluster.reduce((s, p) => s + p.y, 0) / cluster.length,
      };
    });
  }

  return { assignments, centroids };
}

export interface PcaResult {
  projected: number[];
  component: Point2D;
  explainedVarianceRatio: number;
}

/** PCA didático 2D→1D via decomposição analítica da matriz de covariância 2×2. */
export function pca1D(points: Point2D[]): PcaResult {
  const meanX = points.reduce((s, p) => s + p.x, 0) / points.length;
  const meanY = points.reduce((s, p) => s + p.y, 0) / points.length;
  const centered = points.map((p) => ({ x: p.x - meanX, y: p.y - meanY }));

  const covXX = centered.reduce((s, p) => s + p.x * p.x, 0) / points.length;
  const covYY = centered.reduce((s, p) => s + p.y * p.y, 0) / points.length;
  const covXY = centered.reduce((s, p) => s + p.x * p.y, 0) / points.length;

  const trace = covXX + covYY;
  const det = covXX * covYY - covXY * covXY;
  const discriminant = Math.sqrt(Math.max(0, (trace * trace) / 4 - det));
  const lambda1 = trace / 2 + discriminant;
  const lambda2 = trace / 2 - discriminant;

  const component = Math.abs(covXY) > 1e-9
    ? normalize({ x: covXY, y: lambda1 - covXX })
    : (covXX >= covYY ? { x: 1, y: 0 } : { x: 0, y: 1 });

  const projected = centered.map((p) => p.x * component.x + p.y * component.y);
  const explainedVarianceRatio = lambda1 / (lambda1 + lambda2 || 1);

  return { projected, component, explainedVarianceRatio };
}

function normalize(v: Point2D): Point2D {
  const norm = Math.sqrt(v.x * v.x + v.y * v.y) || 1;
  return { x: v.x / norm, y: v.y / norm };
}
