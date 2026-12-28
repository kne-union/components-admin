import { createWithRemoteLoader } from '@kne/remote-loader';
import merge from 'lodash/merge';
import { App, Button, Flex, Input, Radio, Space, Typography, Tag, Spin } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import withLocale from '../../withLocale';
import { useIntl } from '@kne/react-intl';
import { getSourceIcon } from '../../constants';
import { formatSyncSourceLabel } from '../../syncSourceLabels';
import { useEffect, useRef, useState } from 'react';
import { listThirdLoginBindings, listRemovableThirdLoginBindings } from '../listThirdLoginBindings';

const channelKey = item => `${item.source}::${item.targetId || ''}`;

/**
 * 交互对齐「邀请用户」：
 * 1. 列表点「绑定单点登录（SSO）」打开弹窗
 * 2. 选配置项后自动生成链接（单配置直接生成）
 * 3. 展示链接 + 复制；需要时可「重新生成」
 */
const BindModalContent = ({ channels, data, apis, ajax, formatMessage, message }) => {
  const [selectedKey, setSelectedKey] = useState(channels.length === 1 ? channelKey(channels[0]) : undefined);
  const [bindUrl, setBindUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const requestSeq = useRef(0);

  const copyLink = async url => {
    await navigator.clipboard.writeText(url);
    message.success(formatMessage({ id: 'CopySuccess' }));
  };

  const generate = async key => {
    const channel = channels.find(item => channelKey(item) === key);
    if (!channel) {
      return;
    }
    const seq = ++requestSeq.current;
    setGenerating(true);
    try {
      const { data: resData } = await ajax(
        merge({}, apis.thirdLoginBindToken, {
          data: Object.assign(
            { id: data.id, platform: channel.source },
            channel.targetId ? { targetId: channel.targetId } : {}
          )
        })
      );
      if (seq !== requestSeq.current) {
        return;
      }
      if (resData.code !== 0) {
        setBindUrl('');
        return;
      }
      setBindUrl(resData.data?.url || '');
    } finally {
      if (seq === requestSeq.current) {
        setGenerating(false);
      }
    }
  };

  useEffect(() => {
    if (selectedKey) {
      generate(selectedKey);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  const selectedChannel = channels.find(item => channelKey(item) === selectedKey);

  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
        {formatMessage({ id: 'ThirdLoginBindHint' })}
      </Typography.Paragraph>

      {channels.length > 1 ? (
        <div>
          <div style={{ marginBottom: 8 }}>{formatMessage({ id: 'ThirdLoginBindPlatform' })}</div>
          <Radio.Group
            value={selectedKey}
            onChange={e => setSelectedKey(e.target.value)}
            options={channels.map(item => ({
              value: channelKey(item),
              label: (
                <Space align="center">
                  {getSourceIcon(item.source)}
                  <span>{formatSyncSourceLabel(item.source, formatMessage, item.source)}</span>
                  {item.targetId ? <Tag>{item.targetId}</Tag> : null}
                </Space>
              )
            }))}
          />
        </div>
      ) : (
        <Space>
          <Tag icon={getSourceIcon(channels[0].source)} color="processing">
            {formatSyncSourceLabel(channels[0].source, formatMessage, channels[0].source)}
          </Tag>
          {channels[0].targetId ? <Tag>{channels[0].targetId}</Tag> : null}
        </Space>
      )}

      {!selectedChannel ? (
        <Typography.Text type="secondary">{formatMessage({ id: 'ThirdLoginBindPlatform' })}</Typography.Text>
      ) : generating && !bindUrl ? (
        <Flex align="center" gap={8}>
          <Spin size="small" />
          <Typography.Text type="secondary">{formatMessage({ id: 'ThirdLoginBindGenerating' })}</Typography.Text>
        </Flex>
      ) : bindUrl ? (
        <div>
          <div style={{ marginBottom: 8 }}>{formatMessage({ id: 'ThirdLoginBindLink' })}</div>
          <Space.Compact style={{ width: '100%' }}>
            <Input readOnly value={bindUrl} />
            <Button icon={<CopyOutlined />} onClick={() => copyLink(bindUrl)}>
              {formatMessage({ id: 'ThirdLoginBindCopy' })}
            </Button>
          </Space.Compact>
        </div>
      ) : null}
    </Flex>
  );
};

const UnbindModalContent = ({ bindings, data, apis, ajax, formatMessage, message, onSuccess }) => {
  const [selectedPlatform, setSelectedPlatform] = useState(bindings.length === 1 ? bindings[0].platform : undefined);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    if (!selectedPlatform) {
      return;
    }
    setSubmitting(true);
    try {
      const { data: resData } = await ajax(
        merge({}, apis.thirdLoginUnbind, {
          data: { id: data.id, platform: selectedPlatform }
        })
      );
      if (resData.code !== 0) {
        return;
      }
      message.success(formatMessage({ id: 'ThirdLoginUnbindSuccess' }));
      onSuccess && onSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Flex vertical gap={16}>
      <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
        {formatMessage({ id: 'ThirdLoginUnbindSelectHint' })}
      </Typography.Paragraph>
      <Radio.Group
        value={selectedPlatform}
        onChange={e => setSelectedPlatform(e.target.value)}
        options={bindings.map(item => ({
          value: item.platform,
          label: (
            <Space align="center">
              {getSourceIcon(item.platform)}
              <span>{formatSyncSourceLabel(item.platform, formatMessage, item.platform)}</span>
            </Space>
          )
        }))}
      />
      <Flex justify="flex-end">
        <Button type="primary" loading={submitting} disabled={!selectedPlatform} onClick={submit}>
          {formatMessage({ id: 'ThirdLoginUnbind' })}
        </Button>
      </Flex>
    </Flex>
  );
};

const BindThirdLoginInner = createWithRemoteLoader({
  modules: ['components-core:LoadingButton', 'components-core:ConfirmButton', 'components-core:Modal@useModal', 'components-core:Global@usePreset']
})(({ remoteModules, data, apis, onSuccess, mode = 'bind', ...props }) => {
  const [LoadingButton, ConfirmButton, useModal, usePreset] = remoteModules;
  const { ajax } = usePreset();
  const modal = useModal();
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const removableBindings = listRemovableThirdLoginBindings(data?.options, data?.syncSource);

  if (mode === 'unbind') {
    if (removableBindings.length === 1) {
      const platform = removableBindings[0].platform;
      return (
        <ConfirmButton
          {...props}
          message={formatMessage({ id: 'ThirdLoginUnbindConfirm' })}
          onClick={async () => {
            const { data: resData } = await ajax(
              merge({}, apis.thirdLoginUnbind, {
                data: { id: data.id, platform }
              })
            );
            if (resData.code !== 0) {
              return;
            }
            message.success(formatMessage({ id: 'ThirdLoginUnbindSuccess' }));
            onSuccess && onSuccess();
          }}
        />
      );
    }

    return (
      <LoadingButton
        {...props}
        onClick={() => {
        modal({
          title: formatMessage({ id: 'ThirdLoginUnbind' }),
          size: 'small',
          width: 480,
          footer: null,
          children: (
            <UnbindModalContent
              bindings={removableBindings}
              data={data}
              apis={apis}
              ajax={ajax}
              formatMessage={formatMessage}
              message={message}
              onSuccess={onSuccess}
            />
          )
        });
        }}
      />
    );
  }

  return (
    <LoadingButton
      {...props}
      onClick={async () => {
        const { data: configRes } = await ajax(merge({}, apis.thirdLoginConfig));
        if (configRes.code !== 0) {
          return;
        }
        const boundPlatforms = new Set(listThirdLoginBindings(data?.options).map(item => item.platform));
        const channels = (configRes.data?.list || []).filter(item => !boundPlatforms.has(String(item.source)));
        if (!(configRes.data?.list || []).length) {
          message.warning(formatMessage({ id: 'ThirdLoginNoChannel' }));
          return;
        }
        if (!channels.length) {
          message.warning(formatMessage({ id: 'ThirdLoginAllBound' }));
          return;
        }

        modal({
          title: formatMessage({ id: 'ThirdLoginBind' }),
          size: 'small',
          width: 560,
          footer: null,
          children: <BindModalContent channels={channels} data={data} apis={apis} ajax={ajax} formatMessage={formatMessage} message={message} />
        });
      }}
    />
  );
});

export default withLocale(BindThirdLoginInner);
