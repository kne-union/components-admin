import { createWithRemoteLoader } from '@kne/remote-loader';
import Fetch from '@kne/react-fetch';
import { useIntl } from '@kne/react-intl';
import { App } from 'antd';
import { ATTEMPT_STATUS, getStatus } from '../enums';
import { formatDateTime, formatDuration, requestApi, COLUMN_WIDTH } from '../utils';
import style from '../style.module.scss';

const responseTag = code => {
  if (code == null || code === '') return { type: 'default', text: '-' };
  const value = Number(code);
  return { type: value >= 200 && value < 300 ? 'success' : value >= 500 ? 'error' : 'warning', text: String(code) };
};

/**
 * 投递记录表（消息详情、端点详情共用）
 * params: 传给 attempt/list 的筛选（messageId / endpointId）
 * renderTarget: 可选，渲染「目标」列（消息详情里显示端点，端点详情里显示消息）
 */
const AttemptTable = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset', 'components-core:TablePage@TableView']
})(({ remoteModules, params, target, onResend }) => {
  const [usePreset, TableView] = remoteModules;
  const { apis, ajax } = usePreset();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();

  return (
    <Fetch
      {...Object.assign({}, apis.webhookAttempt.list, { params: Object.assign({ currentPage: 1, perPage: 50 }, params) })}
      render={({ data, reload }) => {
        const list = data?.pageData || [];
        if (list.length === 0) {
          return <div className={style['empty-hint']}>{formatMessage({ id: 'NoAttempts' })}</div>;
        }
        return (
          <TableView
            rowKey="id"
            size="small"
            dataSource={list}
            renderMobile
            columns={[
              target,
              {
                name: 'status',
                width: COLUMN_WIDTH.status,
                title: formatMessage({ id: 'Status' }),
                renderType: 'status',
                getValueOf: item => getStatus(ATTEMPT_STATUS, item.status, formatMessage)
              },
              {
                name: 'responseStatus',
                width: COLUMN_WIDTH.status,
                title: formatMessage({ id: 'ResponseCode' }),
                renderType: 'tag-short',
                getValueOf: item => responseTag(item.responseStatus)
              },
              {
                name: 'duration',
                width: COLUMN_WIDTH.number,
                title: formatMessage({ id: 'Duration' }),
                getValueOf: item => formatDuration(item.duration)
              },
              {
                name: 'retryCount',
                width: COLUMN_WIDTH.number,
                title: formatMessage({ id: 'RetryCount' }),
                getValueOf: item => item.retryCount ?? 0
              },
              {
                name: 'createdAt',
                width: COLUMN_WIDTH.time,
                title: formatMessage({ id: 'AttemptedAt' }),
                getValueOf: item => formatDateTime(item.createdAt)
              },
              {
                name: 'options',
                title: formatMessage({ id: 'Actions' }),
                renderType: 'options',
                fixed: 'right',
                getValueOf: item => [
                  {
                    children: formatMessage({ id: 'Resend' }),
                    isDelete: false,
                    message: formatMessage({ id: 'ResendConfirm' }),
                    onClick: async () => {
                      const { ok } = await requestApi(ajax, apis.webhookAttempt.resend, { data: { id: item.id } });
                      if (!ok) return;
                      message.success(formatMessage({ id: 'ResendSuccess' }));
                      reload();
                      onResend?.();
                    }
                  }
                ]
              }
            ].filter(Boolean)}
          />
        );
      }}
    />
  );
});

export default AttemptTable;
