import type { CompileTarget, EvidenceRecord, FrontierLangDocument, JsonObject, NativeAstLossRecord, SemanticId, SourceMapRecord, SourceSpan, TypeExpression } from '@shapeshift-labs/frontier-lang-kernel';

export declare const SwiftUiTarget: 'swiftui';
export declare const SwiftUiCompileTarget: CompileTarget;
export declare const SwiftUiSupportedRenderTags: readonly string[];

export interface SwiftUiLanguagePackageMetadata {
  readonly packageName: '@shapeshift-labs/frontier-lang-swiftui';
  readonly version: '0.1.1';
  readonly target: 'swiftui';
  readonly source: 'frontier-view-graph';
  readonly kernelPackage: '@shapeshift-labs/frontier-lang-kernel';
  readonly kernelVersion: '0.3.13';
}

export interface SwiftUiProjectionOptions {
  readonly sourceMapId?: string;
  readonly sourcePath?: string;
  readonly sourceHash?: string;
  readonly target?: CompileTarget;
  readonly targetPath?: string;
  readonly targetHash?: string;
  readonly semanticIndexId?: string;
  readonly universalAstId?: string;
  readonly nativeAstId?: string;
  readonly nativeSourceId?: SemanticId;
  readonly semanticSymbolIdsBySemanticNodeId?: Readonly<Record<SemanticId, string>>;
  readonly semanticOccurrenceIdsBySemanticNodeId?: Readonly<Record<SemanticId, string>>;
  readonly sourceSpansBySemanticNodeId?: Readonly<Record<SemanticId, SourceSpan>>;
  readonly lossIdsBySemanticNodeId?: Readonly<Record<SemanticId, readonly string[]>>;
  readonly evidence?: readonly EvidenceRecord[];
  readonly metadata?: JsonObject;
  readonly moduleName?: string;
  readonly importSwiftUI?: boolean;
}

export interface SwiftUiAstProperty {
  readonly name: string;
  readonly type: string;
  readonly optional: boolean;
}

export interface SwiftUiAstView {
  readonly name: string;
  readonly semanticNodeId: string;
  readonly props: readonly SwiftUiAstProperty[];
  readonly body: readonly string[];
}

export interface SwiftUiAstModule {
  readonly kind: 'frontier.lang.swiftui.module';
  readonly version: 1;
  readonly imports: readonly string[];
  readonly views: readonly SwiftUiAstView[];
  readonly metadata: Record<string, unknown>;
}

export interface SwiftUiProjectionResult {
  readonly kind: 'frontier.lang.swiftui.projection';
  readonly version: 1;
  readonly target: 'swiftui';
  readonly ast: SwiftUiAstModule;
  readonly output: string;
  readonly outputHash: string;
  readonly sourceMap: SourceMapRecord;
  readonly sourceMaps: readonly SourceMapRecord[];
  readonly losses: readonly NativeAstLossRecord[];
  readonly evidence: readonly EvidenceRecord[];
  readonly readiness: 'ready' | 'needs-review' | 'blocked';
  readonly metadata: Record<string, unknown>;
}

export interface SwiftUiSourceMapResult {
  readonly code: string;
  readonly sourceMap: SourceMapRecord;
}

export declare const SwiftUiLanguagePackage: SwiftUiLanguagePackageMetadata;
export declare function swiftUiType(type: TypeExpression | undefined, options?: { readonly optional?: boolean }): string;
export declare function toSwiftUiAst(document: FrontierLangDocument, options?: SwiftUiProjectionOptions): SwiftUiAstModule;
export declare function renderSwiftUiAst(ast: SwiftUiAstModule): string;
export declare function renderSwiftUiAstWithSourceMap(ast: SwiftUiAstModule, options?: SwiftUiProjectionOptions): SwiftUiSourceMapResult;
export declare function projectSwiftUi(document: FrontierLangDocument, options?: SwiftUiProjectionOptions): SwiftUiProjectionResult;
export declare function emitSwiftUi(document: FrontierLangDocument, options?: SwiftUiProjectionOptions): string;
