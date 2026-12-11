export default {
  base: './',
  esbuild: { jsx: 'automatic' },
  server: { proxy: { '/api': { target: 'http://localhost', rewrite: p => '/chrieljhon' + p } } },
};
