let pipeline: ((text: string) => Promise<Float32Array>) | null = null;
let initPromise: Promise<void> | null = null;

async function loadPipeline(): Promise<void> {
  try {
    const { pipeline: createPipeline } = await import('@xenova/transformers');
    const pipe = await createPipeline('feature-extraction', 'Xenova/bge-small-en-v1.5', {
      quantized: true,
    });
    pipeline = async (text: string) => {
      const output = await pipe(text, { pooling: 'mean', normalize: true });
      return new Float32Array(output.data as number[]);
    };
  } catch {
    pipeline = null;
  }
}

export async function embedText(text: string): Promise<Float32Array | null> {
  if (process.env.THINKING_GRAPH_EMBEDDINGS === 'false') return null;
  if (!initPromise) initPromise = loadPipeline();
  await initPromise;
  if (!pipeline) return null;
  try {
    return await pipeline(text);
  } catch {
    return null;
  }
}
