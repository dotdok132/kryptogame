export type CipherCategory =
  | 'substitution'
  | 'transposition'
  | 'signal'
  | 'encoding'
  | 'stego'
  | 'math';

export interface CipherParamDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'number' | 'select';
  defaultValue: string;
  options?: { value: string; label: string }[];
  placeholder?: string;
}

export interface CipherDef {
  id: string;
  name: string;
  aliases: string[];
  category: CipherCategory;
  supportsEncode: boolean;
  params: CipherParamDef[];
  encode?: (input: string, params: Record<string, string>) => string;
  decode: (input: string, params: Record<string, string>) => string;
}

export interface PipelineStep {
  id: string;
  cipherId: string;
  mode: 'decode' | 'encode';
  enabled: boolean;
  params: Record<string, string>;
}
