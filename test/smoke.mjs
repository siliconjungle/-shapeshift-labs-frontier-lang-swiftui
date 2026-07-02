import assert from 'node:assert/strict';
import { createDocument, viewNode } from '@shapeshift-labs/frontier-lang-kernel';
import { SwiftUiLanguagePackage, emitSwiftUi, projectSwiftUi, swiftUiType, toSwiftUiAst } from '../dist/index.js';

const document = createDocument({
  id: 'mod_todo',
  name: 'TodoApp',
  nodes: [
    viewNode({
      id: 'view_todo_list',
      name: 'TodoList',
      reads: ['TodoDb.todos'],
      dispatches: ['action_add'],
      props: [{ id: 'view_prop_disabled', name: 'disabled', type: 'Boolean' }],
      events: [{ id: 'view_event_save', name: 'save', action: 'action_add' }],
      renders: [{
        id: 'render_stack',
        kind: 'element',
        tagName: 'VStack',
        children: ['render_save_button']
      }, {
        id: 'render_save_button',
        kind: 'element',
        tagName: 'Button',
        identityKey: 'save',
        text: 'Save',
        props: [{ name: 'disabled', expression: 'disabled' }],
        events: [{ name: 'press', action: 'save' }]
      }]
    })
  ]
});

assert.equal(SwiftUiLanguagePackage.packageName, '@shapeshift-labs/frontier-lang-swiftui');
assert.equal(swiftUiType('Boolean'), 'Bool');
assert.equal(swiftUiType({ kind: 'list', item: 'Text' }), '[String]');
const ast = toSwiftUiAst(document);
assert.equal(ast.kind, 'frontier.lang.swiftui.module');
assert.equal(ast.views[0].props[0].type, 'Bool');
const output = emitSwiftUi(document, { targetPath: 'TodoViews.swift' });
assert.match(output, /import SwiftUI/);
assert.match(output, /struct TodoListView: View/);
assert.match(output, /var disabled: Bool/);
assert.match(output, /VStack \{ Button\("Save"\) \{ action_add\(\) \}\.disabled\(disabled\) \}/);
assert.match(output, /Button\("Save"\) \{ action_add\(\) \}/);
assert.match(output, /\.disabled\(disabled\)/);
const projection = projectSwiftUi(document, { sourcePath: 'todo.frontier', targetPath: 'TodoViews.swift' });
assert.equal(projection.readiness, 'ready');
assert.equal(projection.sourceMap.target.framework, 'swiftui');
assert.equal(projection.sourceMap.mappings[0].semanticNodeId, 'view_todo_list');
assert.equal(projection.sourceMap.mappings[0].generatedSpan.startLine, 3);
assert.equal(projection.losses.length, 0);
const emptyProjection = projectSwiftUi(createDocument({ id: 'empty', name: 'Empty', nodes: [] }));
assert.equal(emptyProjection.readiness, 'blocked');
assert.equal(emptyProjection.losses[0].severity, 'error');
const warningProjection = projectSwiftUi(createDocument({
  id: 'unsupported',
  name: 'Unsupported',
  nodes: [viewNode({ id: 'view_unsupported', name: 'Unsupported', renders: [{ id: 'render_image', kind: 'element', tagName: 'Image', text: 'Photo' }] })]
}));
assert.equal(warningProjection.readiness, 'needs-review');
assert.equal(warningProjection.evidence[0].status, 'unknown');
assert.equal(warningProjection.losses[0].metadata.tag, 'Image');
console.log('@shapeshift-labs/frontier-lang-swiftui smoke ok');
