import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useState } from 'react';
import { App, Button, Flex, Typography } from 'antd';
import { PlayCircleOutlined } from '@ant-design/icons';
import JsonView from '@kne/json-view';
import '@kne/json-view/dist/index.css';
import { requestApi } from '../utils';
import style from '../style.module.scss';

const DEFAULT_CODE =
  'function handler(webhook) {\n  // Rewrite webhook.method / webhook.url / webhook.payload; set webhook.cancel = true to skip delivery\n  return webhook;\n}';

/** CodeEditor 包成 FormInfo 字段，用法同 JSONEditor */
const CodeField = createWithRemoteLoader({
  modules: ['components-core:FormInfo@hooks', 'components-thirdparty:CodeEditor']
})(({ remoteModules, height = 360, language = 'javascript', ...props }) => {
  const [hooks, CodeEditor] = remoteModules;
  const render = hooks.useDecorator(props);
  return render(({ value, onChange }) => (
    <div className={style['code-editor']}>
      <CodeEditor
        height={height}
        language={language}
        value={value ?? ''}
        onChange={next => onChange(next == null ? '' : String(next))}
        options={{ fontSize: 13, wordWrap: 'on', minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true }}
      />
    </div>
  ));
});

const Editor = createWithRemoteLoader({
  modules: [
    'components-core:FormInfo',
    'components-core:FormInfo@Form',
    'components-core:FormInfo@SubmitButton',
    'components-core:FormInfo@FormApiButton'
  ]
})(({ remoteModules, apis, ajax, endpoint, initial, reload }) => {
  const [FormInfo, Form, SubmitButton, FormApiButton] = remoteModules;
  const { Switch } = FormInfo.fields;
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const [result, setResult] = useState(null);

  const save = async formData => {
    const { ok } = await requestApi(ajax, apis.webhookTransformation.save, {
      data: { endpointId: endpoint.id, code: formData.code, enabled: !!formData.enabled, variables: initial?.variables || {} }
    });
    if (!ok) return false;
    message.success(formatMessage({ id: 'TransformationSaved' }));
    reload();
  };

  const runTest = async ({ formData }) => {
    const { ok, data } = await requestApi(ajax, apis.webhookTransformation.test, {
      data: {
        code: formData.code,
        input: { method: 'POST', url: endpoint.url, payload: { type: endpoint.eventTypes?.[0] || 'test.event', data: { sample: true } } }
      }
    });
    if (!ok) return;
    setResult(data);
  };

  return (
    <Form data={{ code: initial?.code || DEFAULT_CODE, enabled: !!initial?.enabled }} onSubmit={save}>
      <Flex vertical gap={16}>
        <FormInfo
          list={[
            <CodeField key="code" name="code" label={formatMessage({ id: 'TransformationScript' })} rule="REQ" block />,
            <Switch key="enabled" name="enabled" label={formatMessage({ id: 'EnableTransformation' })} />
          ]}
        />
        <Flex gap={8} justify="flex-end" wrap>
          <FormApiButton icon={<PlayCircleOutlined />} onClick={runTest}>
            {formatMessage({ id: 'TestRun' })}
          </FormApiButton>
          <SubmitButton type="primary">{formatMessage({ id: 'Save' })}</SubmitButton>
        </Flex>
        {result ? (
          <div className={style.payload}>
            <Flex justify="space-between" align="center">
              <Typography.Text strong>{formatMessage({ id: result.canceled ? 'TestCanceled' : 'TestOutput' })}</Typography.Text>
              <Button type="link" size="small" onClick={() => setResult(null)}>
                {formatMessage({ id: 'Clear' })}
              </Button>
            </Flex>
            <JsonView data={result.output || result} collapsedFrom={2} />
          </div>
        ) : null}
      </Flex>
    </Form>
  );
});

const TransformationEditor = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, endpoint }) => {
  const [usePreset] = remoteModules;
  const { apis, ajax } = usePreset();
  return (
    <Fetch
      {...Object.assign({}, apis.webhookTransformation.get, { params: { endpointId: endpoint.id } })}
      render={({ data, reload }) => <Editor key={data?.code || ''} apis={apis} ajax={ajax} endpoint={endpoint} initial={data} reload={reload} />}
    />
  );
});

export default TransformationEditor;
