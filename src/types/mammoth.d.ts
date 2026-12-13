declare module 'mammoth/mammoth.browser' {
  interface MammothImage {
    read(encoding: 'base64'): Promise<string>;
    contentType: string;
  }
  const mammoth: {
    convertToHtml(input: { arrayBuffer: ArrayBuffer }, options?: {
      convertImage?: unknown;
      externalFileAccess?: boolean;
    }): Promise<{ value: string; messages: Array<{ type: string; message: string }> }>;
    images: {
      dataUri: unknown;
    };
  };
  export default mammoth;
}
