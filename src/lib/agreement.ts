import { MAX_AGREEMENT_BYTES } from '../mock/data';

/** 文件头（魔数）校验：扩展名与 MIME 都可以伪造，内容必须以真实文件头为准。 */
export function isPdfMagic(head: Uint8Array): boolean {
  return (
    head.length >= 5 &&
    head[0] === 0x25 && // %
    head[1] === 0x50 && // P
    head[2] === 0x44 && // D
    head[3] === 0x46 && // F
    head[4] === 0x2d // -
  );
}

export function isJpegMagic(head: Uint8Array): boolean {
  return head.length >= 3 && head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
}

/** 读取文件头：优先 Blob.arrayBuffer，jsdom 等环境回退 FileReader。 */
async function readHead(file: File, length = 8): Promise<Uint8Array> {
  const blob = file.slice(0, length);
  if (typeof blob.arrayBuffer === 'function') {
    return new Uint8Array(await blob.arrayBuffer());
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error ?? new Error('读取文件头失败'));
    reader.readAsArrayBuffer(blob);
  });
}

export interface AgreementFileKind {
  kind: 'pdf' | 'jpeg';
}

/** 判断文件声明的类型（扩展名或 MIME），不读内容。 */
export function declaredAgreementKind(file: File): AgreementFileKind | null {
  const name = file.name.toLowerCase();
  if (name.endsWith('.pdf') || file.type === 'application/pdf') return { kind: 'pdf' };
  if (/\.jpe?g$/.test(name) || file.type === 'image/jpeg') return { kind: 'jpeg' };
  return null;
}

/**
 * 上传前校验：类型、大小与文件头魔数。任一项不符直接抛错，由调用方展示提示。
 * 真实服务端仍必须重新校验 MIME/魔数并做病毒扫描，前端校验只用于提前拦截明显错误。
 */
export async function assertAgreementFile(file: File): Promise<AgreementFileKind> {
  const declared = declaredAgreementKind(file);
  if (!declared) throw new Error('仅支持 PDF 或 JPG 格式的授权书扫描件');
  if (file.size > MAX_AGREEMENT_BYTES) throw new Error('授权书文件不能超过 10MB');

  const head = await readHead(file);
  if (declared.kind === 'pdf' && !isPdfMagic(head)) {
    throw new Error('文件内容不是有效的 PDF（文件头校验未通过）');
  }
  if (declared.kind === 'jpeg' && !isJpegMagic(head)) {
    throw new Error('文件内容不是有效的 JPG（文件头校验未通过）');
  }
  return declared;
}
