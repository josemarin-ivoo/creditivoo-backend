module.exports = {
  apps: [
    {
      name: 'ivoo-api-dev',
      script: 'dist/src/index.js',  
      node_args: '--enable-source-maps',
      env: {
        NODE_ENV: 'dev',
        PORT: 3000
      }
    }
  ]
}
