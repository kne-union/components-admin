import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { useSearchParams } from 'react-router-dom';
import BizUnit from '@components/BizUnit';
import withLocale from '../withLocale';
import Menu from '../Menu';
import FormFields from '../FormFields';
import { PartitionOutlined } from '@ant-design/icons';
import { defaultColors } from '@kne/react-box';
import StatusTag from '../components/StatusTag';
import CopyText from '../components/CopyText';
import DetailHero from '../components/DetailHero';
import createCardRenders from '../components/cardRenders';
import style from '../style.module.scss';
import { RESOURCE_STATUS, SINK_TYPES, getStatus, toOptions, toPlainOptions } from '../enums';
import { crudApis, parseJsonText, requestApi, toJsonText, COLUMN_WIDTH } from '../utils';

const formatWait = value => (value == null ? '-' : `${value}s`);

const SinkList = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(({ remoteModules, baseUrl, pageProps = {}, stream }) => {
  const [usePreset] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const sinkApis = crudApis(apis.webhookStream.sink, {
    extra: { urlParams: { streamId: String(stream.id) } },
    toPayload: formData =>
      Object.assign({}, formData, {
        streamId: stream.id,
        config: parseJsonText(formData.config, {}),
        transformation: formData.transformation ? parseJsonText(formData.transformation, null) : undefined
      })
  });
  // 保存时：headers / transformation 走窄接口，其它字段仍走 sink/save
  sinkApis.save = ({ formData, data }) => ({
    loader: async () => {
      const payload = Object.assign({}, formData, {
        streamId: stream.id,
        config: parseJsonText(formData.config, {}),
        transformation:
          formData.transformation != null && String(formData.transformation).trim() ? parseJsonText(formData.transformation, null) : null
      });
      const headers = payload.config?.headers;
      const configWithoutHeaders = Object.assign({}, payload.config);
      if (headers) {
        delete configWithoutHeaders.headers;
      }
      const saved = await requestApi(ajax, apis.webhookStream.sink.save, {
        urlParams: { streamId: String(stream.id) },
        data: {
          id: data.id,
          config: configWithoutHeaders,
          batchSize: payload.batchSize,
          maxWaitSecs: payload.maxWaitSecs,
          status: payload.status,
          eventTypes: payload.eventTypes
        }
      });
      if (!saved.ok) {
        throw new Error('save sink failed');
      }
      // headers 走窄接口：表单里把 headers 整个删掉时也要用 replace + {} 真正清空
      const headerRes = await requestApi(ajax, apis.webhookStream.sink.saveHeaders, {
        urlParams: { streamId: String(stream.id) },
        data: { id: saved.data?.id ?? data.id, headers: headers && typeof headers === 'object' ? headers : {}, mode: 'replace' }
      });
      if (!headerRes.ok) {
        throw new Error('save sink headers failed');
      }
      const transformRes = await requestApi(ajax, apis.webhookStream.sink.saveTransformation, {
        urlParams: { streamId: String(stream.id) },
        data: { id: data.id, transformation: payload.transformation }
      });
      if (!transformRes.ok) {
        throw new Error('save sink transformation failed');
      }
      // 窄写接口可能只回部分字段；再拉 detail 保证编辑回填拿到完整 config / transformation
      const detailRes = await requestApi(ajax, apis.webhookStream.sink.detail, {
        urlParams: { streamId: String(stream.id) },
        params: { id: saved.data?.id ?? data.id }
      });
      return detailRes.ok ? detailRes.data : headerRes.data || transformRes.data || saved.data;
    }
  });

  return (
    <BizUnit
      isNext
      name="webhook-sink-list"
      allowKeywordSearch={false}
      page={Object.assign(
        {
          title: formatMessage({ id: 'StreamSinksTitle' }, { name: stream.name || stream.id }),
          backUrl: `${baseUrl}/streams`,
          menu: <Menu baseUrl={baseUrl} />
        },
        pageProps
      )}
      apis={sinkApis}
      getColumns={() => [
        { name: 'type', width: COLUMN_WIDTH.name, title: formatMessage({ id: 'SinkType' }), renderType: 'main' },
        { name: 'batchSize', width: COLUMN_WIDTH.number, title: formatMessage({ id: 'BatchSize' }) },
        {
          name: 'maxWaitSecs',
          width: COLUMN_WIDTH.number,
          title: formatMessage({ id: 'MaxWaitSecs' }),
          getValueOf: item => formatWait(item.maxWaitSecs)
        },
        {
          name: 'status',
          width: COLUMN_WIDTH.status,
          title: formatMessage({ id: 'Status' }),
          renderType: 'status',
          getValueOf: item => getStatus(RESOURCE_STATUS, item.status, formatMessage)
        }
      ]}
      getFormInner={() => (
        <FormFields
          fields={[
            { name: 'type', label: formatMessage({ id: 'SinkType' }), required: true, renderType: 'select', options: toPlainOptions(SINK_TYPES) },
            { name: 'batchSize', label: formatMessage({ id: 'BatchSize' }), renderType: 'number', min: 1 },
            { name: 'maxWaitSecs', label: formatMessage({ id: 'MaxWaitSecs' }), renderType: 'number', min: 0 },
            { name: 'status', label: formatMessage({ id: 'Status' }), renderType: 'select', options: toOptions(RESOURCE_STATUS, formatMessage) },
            {
              name: 'config',
              label: formatMessage({ id: 'SinkConfig' }),
              renderType: 'code',
              json: true,
              tips: formatMessage({ id: 'SinkConfigTips' })
            },
            {
              name: 'transformation',
              label: formatMessage({ id: 'EnableTransformation' }),
              renderType: 'code',
              json: true
            }
          ]}
        />
      )}
      getActionList={({ data }) => [
        { name: 'remove', reset: () => ({ confirmMessage: formatMessage({ id: 'DeleteSinkConfirm' }, { name: data.type }) }) }
      ]}
      options={{
        bizName: formatMessage({ id: 'Sink' }),
        createButtonProps: { children: formatMessage({ id: 'CreateSink' }) },
        formSize: 'default',
        createFormModalProps: { formProps: { data: { batchSize: 100, maxWaitSecs: 5, status: 'active' } } },
        saveData: item => Object.assign({}, item, { config: toJsonText(item.config), transformation: toJsonText(item.transformation) }),
        tableProps: Object.assign(
          {
            topArea: tableData => {
              const sinks = tableData?.pageData || [];
              return (
                <div className={style['top-area']}>
                  <DetailHero
                    icon={<PartitionOutlined />}
                    tone={defaultColors.Green}
                    title={stream.name || stream.id}
                    tags={stream.status ? <StatusTag {...getStatus(RESOURCE_STATUS, stream.status, formatMessage)} /> : null}
                    description={stream.description}
                    meta={[
                      { label: formatMessage({ id: 'StreamId' }), value: <CopyText value={stream.id} /> },
                      { label: formatMessage({ id: 'Sinks' }), value: (tableData?.totalCount ?? sinks.length).toLocaleString() },
                      {
                        label: formatMessage({ id: 'ActiveSinks' }),
                        value: sinks.filter(item => item.status === 'active').length.toLocaleString()
                      }
                    ]}
                  />
                </div>
              );
            }
          },
          createCardRenders(item => ({
            title: item.type,
            extra: <StatusTag {...getStatus(RESOURCE_STATUS, item.status, formatMessage)} />,
            fields: [
              { label: formatMessage({ id: 'BatchSize' }), value: item.batchSize },
              { label: formatMessage({ id: 'MaxWaitSecs' }), value: formatWait(item.maxWaitSecs) }
            ]
          }))
        )
      }}
    />
  );
});

const StreamSinks = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, ...props }) => {
    const [usePreset] = remoteModules;
    const { apis } = usePreset();
    const [searchParams] = useSearchParams();
    const streamId = searchParams.get('streamId');
    return (
      <Fetch
        {...Object.assign({}, apis.webhookStream.detail, { params: { id: streamId } })}
        render={({ data }) => <SinkList {...props} stream={data || { id: streamId }} />}
      />
    );
  })
);

export default StreamSinks;
