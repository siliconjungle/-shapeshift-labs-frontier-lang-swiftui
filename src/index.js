import { createSourceMapRecord, hashSemanticValue } from '@shapeshift-labs/frontier-lang-kernel';

export const SwiftUiTarget = 'swiftui';
export const SwiftUiSupportedRenderTags = Object.freeze(['Button', 'Text', 'Label', 'VStack', 'HStack']);
export const SwiftUiCompileTarget = Object.freeze({
  language: 'swift',
  platform: 'native',
  framework: 'swiftui',
  adapterPackage: '@shapeshift-labs/frontier-lang-swiftui'
});
export const SwiftUiLanguagePackage = Object.freeze({
  packageName: '@shapeshift-labs/frontier-lang-swiftui',
  version: '0.1.1',
  target: SwiftUiTarget,
  source: 'frontier-view-graph',
  kernelPackage: '@shapeshift-labs/frontier-lang-kernel',
  kernelVersion: '0.3.13'
});

export function emitSwiftUi(document, options = {}) {
  return projectSwiftUi(document, options).output;
}

export function projectSwiftUi(document, options = {}) {
  const ast = toSwiftUiAst(document, options);
  const output = renderSwiftUiAst(ast);
  const outputHash = hashSemanticValue(output);
  const losses = collectProjectionLosses(document, ast);
  const evidence = [{
    id: `evidence_${idFragment(document.id ?? 'document')}_swiftui_projection`,
    kind: 'proof',
    status: losses.some((loss) => loss.severity === 'error') ? 'failed' : losses.length ? 'unknown' : 'passed',
    summary: `Projected ${ast.views.length} Frontier view node(s) to SwiftUI source.`,
    metadata: { packageName: SwiftUiLanguagePackage.packageName, outputHash }
  }];
  const targetPath = options.targetPath ?? `${safeIdentifier(document.name ?? 'FrontierViews')}.swift`;
  const sourceMap = createSourceMapRecord({
    id: options.sourceMapId ?? `sourcemap_${idFragment(document.id ?? 'document')}_swiftui`,
    sourcePath: options.sourcePath,
    target: SwiftUiCompileTarget,
    targetPath,
    targetHash: outputHash,
    mappings: ast.views.map((view) => ({
      id: `mapping_${idFragment(view.semanticNodeId)}_swiftui`,
      semanticNodeId: view.semanticNodeId,
      target: SwiftUiCompileTarget,
      generatedName: view.name,
      generatedSpan: { target: SwiftUiCompileTarget, targetPath, targetHash: outputHash, startLine: viewStartLine(output, view.name), generatedName: view.name },
      precision: 'declaration',
      preservation: 'semantic',
      evidenceIds: evidence.map((record) => record.id),
      lossIds: losses.filter((loss) => loss.semanticSymbolId === view.semanticNodeId || loss.nodeId === view.semanticNodeId).map((loss) => loss.id),
      metadata: { projection: 'swiftui-view' }
    })),
    evidence
  });
  return {
    kind: 'frontier.lang.swiftui.projection',
    version: 1,
    target: SwiftUiTarget,
    ast,
    output,
    outputHash,
    sourceMap,
    sourceMaps: [sourceMap],
    losses,
    evidence,
    readiness: readinessFor(losses, ast),
    metadata: { packageName: SwiftUiLanguagePackage.packageName, targetPath }
  };
}

export function toSwiftUiAst(document, options = {}) {
  const views = Object.values(document.nodes ?? {})
    .filter((node) => node?.kind === 'view')
    .map((view) => projectView(view));
  return {
    kind: 'frontier.lang.swiftui.module',
    version: 1,
    imports: options.importSwiftUI === false ? [] : ['SwiftUI'],
    views,
    metadata: { documentId: document.id, moduleName: options.moduleName ?? document.name }
  };
}

export function renderSwiftUiAst(ast) {
  return renderSwiftUiAstWithSourceMap(ast).code;
}

export function renderSwiftUiAstWithSourceMap(ast, options = {}) {
  const lines = [];
  for (const imported of ast.imports ?? []) lines.push(`import ${imported}`);
  if (lines.length) lines.push('');
  const viewStarts = new Map();
  for (const view of ast.views) {
    viewStarts.set(view.semanticNodeId, { line: lines.length + 1, name: view.name });
    lines.push(`struct ${view.name}: View {`);
    for (const prop of view.props) lines.push(`  var ${prop.name}: ${prop.type}`);
    if (view.props.length) lines.push('');
    lines.push('  var body: some View {');
    for (const line of view.body) lines.push(`    ${line}`);
    lines.push('  }');
    lines.push('}');
    lines.push('');
  }
  const code = lines.join('\n').trimEnd() + '\n';
  const targetPath = options.targetPath ?? `${safeIdentifier(ast.metadata?.moduleName ?? 'FrontierViews')}.swift`;
  const targetHash = options.targetHash ?? hashSemanticValue(code);
  const evidence = options.evidence ?? [{
    id: `evidence_${idFragment(ast.metadata?.documentId ?? ast.kind)}_swiftui_source_map`,
    kind: 'projection',
    status: 'unknown',
    summary: 'SwiftUI generated source carries declaration-level Frontier view mappings.',
    metadata: {
      packageName: SwiftUiLanguagePackage.packageName,
      runtimeEquivalenceClaim: false,
      sourceMapPrecision: 'declaration'
    }
  }];
  const sourceMap = createSourceMapRecord({
    kind: 'frontier.lang.sourceMap',
    version: 1,
    id: options.sourceMapId ?? `sourcemap_${idFragment(ast.metadata?.documentId ?? ast.kind)}_swiftui`,
    sourcePath: options.sourcePath,
    sourceHash: options.sourceHash,
    target: SwiftUiCompileTarget,
    targetPath,
    targetHash,
    semanticIndexId: options.semanticIndexId,
    universalAstId: options.universalAstId,
    nativeAstId: options.nativeAstId,
    nativeSourceId: options.nativeSourceId,
    mappings: (ast.views ?? []).map((view, index) => swiftUiSourceMapMapping(view, index, viewStarts.get(view.semanticNodeId), targetPath, targetHash, options, evidence)),
    evidence,
    metadata: {
      ...(options.metadata ?? {}),
      generatedSpanStrategy: 'swiftui-renderer-declaration-block',
      precision: 'declaration',
      runtimeEquivalenceClaim: false,
      sourceMapImplication: 'Generated spans cover SwiftUI view declarations and are not token-exact runtime proof.'
    }
  });
  return { code, sourceMap };
}

export function swiftUiType(type, options = {}) {
  const optional = options.optional === true;
  const base = type === 'Boolean' ? 'Bool'
    : type === 'Text' || type === 'String' ? 'String'
      : type === 'Number' ? 'Double'
        : typeof type === 'string' ? safeIdentifier(type)
          : type?.kind === 'list' || type?.kind === 'set' ? `[${swiftUiType(type.item)}]`
            : type?.kind === 'map' ? `[${swiftUiType(type.key)}: ${swiftUiType(type.value)}]`
              : 'Any';
  return optional ? `${base}?` : base;
}

function projectView(view) {
  const events = new Map((view.events ?? []).map((event) => [event.name, event]));
  const renderById = new Map((view.renders ?? []).map((render) => [render.id, render]));
  const childIds = new Set((view.renders ?? []).flatMap((render) => render.children ?? []));
  const roots = (view.renders ?? []).filter((render) => !childIds.has(render.id));
  return {
    name: `${safeIdentifier(view.name)}View`,
    semanticNodeId: view.id,
    props: (view.props ?? []).map((prop) => ({ name: safeIdentifier(prop.name), type: swiftUiType(prop.type, { optional: prop.optional }), optional: prop.optional === true })),
    body: renderNodes(roots, events, renderById)
  };
}

function renderNodes(nodes, events, renderById) {
  if (!nodes.length) return ['EmptyView()'];
  return nodes.map((node) => renderNode(node, events, renderById));
}

function renderNode(node, events, renderById) {
  const tag = node.tagName ?? node.component ?? node.kind;
  const text = JSON.stringify(node.text ?? tag ?? '');
  if (tag === 'Button') return renderButton(node, events, text);
  if (tag === 'VStack' || tag === 'HStack') return `${tag} { ${renderChildNodes(node, events, renderById).join(' ')} }`;
  if (tag === 'Text' || tag === 'Label') return `Text(${text})${renderModifiers(node)}`;
  return `Text(${JSON.stringify(node.text ?? `Unsupported ${tag}`)})${renderModifiers(node)}`;
}

function renderChildNodes(node, events, renderById) {
  return (node.children ?? [])
    .map((child) => typeof child === 'string' ? renderById.get(child) : child)
    .filter(Boolean)
    .map((child) => renderNode(child, events, renderById));
}

function renderButton(node, events, text) {
  const actionName = node.events?.[0]?.action;
  const action = events.get(actionName)?.action ?? actionName;
  return `Button(${text}) { ${safeIdentifier(String(action ?? 'action'))}() }${renderModifiers(node)}`;
}

function renderModifiers(node) {
  const props = node.props ?? [];
  return props.map((prop) => prop.name === 'disabled' ? `.disabled(${safeExpression(prop)})` : '').filter(Boolean).join('');
}

function safeExpression(prop) {
  if (typeof prop.value === 'boolean') return String(prop.value);
  if (typeof prop.value === 'string') return JSON.stringify(prop.value);
  return safeIdentifier(String(prop.expression ?? prop.name));
}

function collectProjectionLosses(document, ast) {
  const losses = [];
  const views = Object.values(document.nodes ?? {}).filter((node) => node?.kind === 'view');
  if (!views.length) losses.push(projectionLoss('document', 'error', 'No Frontier view nodes were available to project.'));
  for (const view of views) {
    for (const render of flattenRenderNodes(view.renders ?? [])) {
      const tag = render.tagName ?? render.component ?? render.kind;
      if (!SwiftUiSupportedRenderTags.includes(tag)) losses.push(projectionLoss(view.id, 'warning', `Render node ${tag} used SwiftUI fallback output.`, { tag }));
    }
  }
  if (!ast.views.length) losses.push(projectionLoss('document', 'error', 'SwiftUI AST contains no views.'));
  return losses;
}

function projectionLoss(nodeId, severity, message, metadata = {}) {
  return { id: `loss_${idFragment(nodeId)}_${idFragment(message)}`, severity, phase: 'project', targetFormat: SwiftUiTarget, kind: 'targetProjectionLoss', message, nodeId, metadata };
}

function readinessFor(losses, ast) {
  if (!ast.views.length || losses.some((loss) => loss.severity === 'error')) return 'blocked';
  return losses.length ? 'needs-review' : 'ready';
}

function flattenRenderNodes(nodes) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const out = [];
  for (const node of nodes) visitRenderNode(node, byId, out);
  return out;
}

function visitRenderNode(node, byId, out) {
  if (!node) return;
  out.push(node);
  for (const child of node.children ?? []) visitRenderNode(typeof child === 'string' ? byId.get(child) : child, byId, out);
}

function viewStartLine(output, viewName) {
  const index = output.indexOf(`struct ${viewName}: View`);
  return index < 0 ? undefined : output.slice(0, index).split('\n').length;
}

function swiftUiSourceMapMapping(view, index, start, targetPath, targetHash, options, evidence) {
  const semanticNodeId = view.semanticNodeId;
  return {
    id: `mapping_${idFragment(semanticNodeId ?? view.name ?? index)}_swiftui`,
    semanticNodeId,
    semanticSymbolId: options.semanticSymbolIdsBySemanticNodeId?.[semanticNodeId],
    semanticOccurrenceId: options.semanticOccurrenceIdsBySemanticNodeId?.[semanticNodeId],
    sourceSpan: options.sourceSpansBySemanticNodeId?.[semanticNodeId],
    target: SwiftUiCompileTarget,
    generatedName: view.name,
    generatedSpan: {
      target: SwiftUiCompileTarget,
      targetPath,
      targetHash,
      startLine: start?.line,
      generatedName: view.name
    },
    precision: 'declaration',
    preservation: 'semantic',
    evidenceIds: evidence.map((record) => record.id),
    lossIds: options.lossIdsBySemanticNodeId?.[semanticNodeId] ?? [],
    metadata: {
      projection: 'swiftui-view',
      generatedSpanStrategy: 'swiftui-renderer-declaration-block',
      runtimeEquivalenceClaim: false,
      ordinal: index
    }
  };
}

function safeIdentifier(value) {
  const text = String(value ?? 'Value').replace(/[^A-Za-z0-9_]/g, '_');
  return /^[A-Za-z_]/.test(text) ? text : `_${text}`;
}

function idFragment(value) {
  return safeIdentifier(String(value).toLowerCase()).slice(0, 48);
}
