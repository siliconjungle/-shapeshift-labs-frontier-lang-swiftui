import { createDocument, viewNode } from '@shapeshift-labs/frontier-lang-kernel';
import { emitSwiftUi } from '../dist/index.js';

const document = createDocument({
  id: 'bench_swiftui',
  name: 'BenchSwiftUi',
  nodes: [viewNode({ id: 'view_bench', name: 'Bench', renders: [{ id: 'render_text', kind: 'element', tagName: 'Text', text: 'Bench' }] })]
});

for (let i = 0; i < 100; i++) emitSwiftUi(document);
console.log('@shapeshift-labs/frontier-lang-swiftui bench smoke ok');
