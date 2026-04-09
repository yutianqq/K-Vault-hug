const assert = require('assert');
const fs = require('node:fs');
const path = require('node:path');

describe('Hugging Face Space runtime packaging', function () {
  it('drops root privileges and grants UID 1000 access to persistent data', function () {
    const dockerfile = fs.readFileSync(path.join(__dirname, '..', 'Dockerfile'), 'utf8');

    assert.match(
      dockerfile,
      /\bUSER\s+1000\b/,
      'Dockerfile should run as Hugging Face UID 1000.'
    );
    assert.match(
      dockerfile,
      /chown\s+-R\s+1000:1000[^\n]*\/data/,
      'Dockerfile should grant UID 1000 ownership of /data.'
    );
  });

  it('renders nginx config into a user-writable path for non-root startup', function () {
    const startScript = fs.readFileSync(
      path.join(__dirname, '..', 'scripts', 'start-hf-space.sh'),
      'utf8'
    );
    const nginxTemplate = fs.readFileSync(
      path.join(__dirname, '..', 'frontend', 'nginx.huggingface.conf.template'),
      'utf8'
    );

    assert.doesNotMatch(
      startScript,
      /\/etc\/nginx\/http\.d\/default\.conf/,
      'start-hf-space.sh should not need to write into /etc/nginx at runtime.'
    );
    assert.match(
      startScript,
      /\/tmp\/nginx\/nginx\.conf/,
      'start-hf-space.sh should render nginx config into /tmp/nginx/nginx.conf.'
    );
    assert.match(
      startScript,
      /nginx\s+-c\s+"\$NGINX_CONF"\s+-g\s+'daemon off;'/,
      'start-hf-space.sh should start nginx with the generated non-root config.'
    );
    assert.match(
      nginxTemplate,
      /pid\s+\/tmp\/nginx\/nginx\.pid;/,
      'The nginx template should keep its pid file in /tmp/nginx.'
    );
    assert.match(
      nginxTemplate,
      /client_body_temp_path\s+\/tmp\/nginx\/client_temp;/,
      'The nginx template should keep temp files in /tmp/nginx.'
    );
  });
});
