type R2PutValue = ReadableStream | ArrayBuffer | ArrayBufferView | string | Blob | null

type R2BucketLike = {
  put: (
    key: string,
    value: R2PutValue,
    options?: { httpMetadata?: { contentType?: string, cacheControl?: string } },
  ) => Promise<unknown>
}

export function useR2(): R2BucketLike {
  // @ts-expect-error globalThis.__env__ is not defined
  const r2 = process.env.R2 || globalThis.__env__?.R2 || globalThis.R2
  if (!r2?.put)
    throw new Error('R2 binding is not configured.')
  return r2 as R2BucketLike
}
