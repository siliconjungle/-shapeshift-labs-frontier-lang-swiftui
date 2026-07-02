import { SwiftUiLanguagePackage, emitSwiftUi, projectSwiftUi, renderSwiftUiAst, renderSwiftUiAstWithSourceMap, swiftUiType, toSwiftUiAst } from '../src/index.js';
import type { SwiftUiAstModule, SwiftUiProjectionOptions, SwiftUiProjectionResult } from '../src/index.js';
import type { FrontierLangDocument } from '@shapeshift-labs/frontier-lang-kernel';

const document = { id: 'doc', name: 'Doc', nodes: {} } as FrontierLangDocument;
const options: SwiftUiProjectionOptions = { sourcePath: 'doc.frontier', targetPath: 'Doc.swift' };
const ast: SwiftUiAstModule = toSwiftUiAst(document, options);
const projection: SwiftUiProjectionResult = projectSwiftUi(document, options);
const packageName: '@shapeshift-labs/frontier-lang-swiftui' = SwiftUiLanguagePackage.packageName;

void ast;
void projection;
void packageName;
void swiftUiType('Text');
void renderSwiftUiAst(toSwiftUiAst(document));
void renderSwiftUiAstWithSourceMap(toSwiftUiAst(document), options);
void emitSwiftUi(document, options);
