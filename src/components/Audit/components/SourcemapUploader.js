import { useEffect, useRef, useState } from 'react';
import { App, AutoComplete, Button, Input, Upload } from 'antd';
import { DeleteOutlined, FolderOpenOutlined, InboxOutlined } from '@ant-design/icons';
import { Panel } from '../../../utils/dashboard/ui';
import { encodeSourcemap, isSameScript, isScriptFile, toScriptFile, toSourcemapFiles } from '../diagnostics';
import { getLabel } from '../schema';
import { formatBytes, requestApi, toCompact } from '../utils';
import { useAudit } from './hooks';
import { StatusTag } from './ui';
import style from '../style.module.scss';

const STATUS_TYPES = { uploading: 'processing', done: 'success', failed: 'error' };

/** 批量上传：选择文件或整个构建目录，脚本路径自动识别，逐个上传并保留失败项 */
const SourcemapUploader = ({ defaultRelease, groups, maxBytes, onUploaded, onClose }) => {
  const { apis, ajax, app, formatMessage } = useAudit();
  const { message } = App.useApp();
  const [release, setRelease] = useState(defaultRelease || '');
  const [items, setItems] = useState([]);
  const [skipped, setSkipped] = useState(0);
  const [running, setRunning] = useState(false);
  const rootRef = useRef(null);
  const active = useRef(true);
  const nextKey = useRef(0);
  const t = (id, values) => formatMessage({ id }, values);

  useEffect(() => {
    active.current = true;
    rootRef.current?.scrollIntoView({ block: 'nearest' });
    return () => {
      active.current = false;
    };
  }, []);

  const name = release.trim();
  const missing = groups.find(group => group.name === name)?.missing || [];
  const pending = items.filter(item => item.status !== 'done');
  const getError = item => {
    if (item.status === 'done') return null;
    if (!isScriptFile(item.path)) return t('SourcemapFileInvalid');
    if (items.some(other => other !== item && toScriptFile(other.path) === toScriptFile(item.path))) return t('SourcemapDuplicate');
    return null;
  };
  const invalid = pending.some(getError);
  const matched = missing.filter(script => items.some(item => isSameScript(item.path, script.file))).length;
  const patch = (key, next) => setItems(list => list.map(item => (item.key === key ? { ...item, ...next } : item)));

  const picker = folder => ({
    multiple: true,
    directory: folder,
    showUploadList: false,
    disabled: running,
    beforeUpload: (file, fileList) => {
      // 每个文件都会触发一次，整批只处理一次
      if (file === fileList[0]) {
        const picked = toSourcemapFiles(fileList, folder);
        setSkipped(fileList.length - picked.length);
        setItems(list => [
          ...list,
          ...picked.map(item => {
            nextKey.current += 1;
            return { ...item, key: nextKey.current };
          })
        ]);
      }
      return false;
    }
  });

  const upload = async () => {
    setRunning(true);
    let failed = 0;
    for (const item of pending) {
      if (!active.current) return;
      patch(item.key, { status: 'uploading', error: null });
      let error = null;
      try {
        const content = await encodeSourcemap(item.file, maxBytes);
        const { ok } = await requestApi(ajax, apis.sourcemap.upload, {
          data: { ...toCompact({ app, release: name, file: toScriptFile(item.path) }), ...content }
        });
        if (!ok) error = t('SourcemapUploadFailed');
      } catch (e) {
        error = t(e.code || 'SourcemapReadFailed', { size: formatBytes(maxBytes) });
      }
      if (error) failed += 1;
      if (active.current) patch(item.key, { status: error ? 'failed' : 'done', error });
    }
    if (!active.current) return;
    setRunning(false);
    if (failed < pending.length) onUploaded(name);
    if (failed) return;
    message.success(t('SourcemapUploadedCount', { count: pending.length }));
    onClose();
  };

  const failedCount = items.filter(item => item.status === 'failed').length;
  return (
    <div ref={rootRef}>
      <Panel
        title={t('SourcemapUpload')}
        subtitle={t('SourcemapUploadHint')}
        extra={
          <Button size="small" disabled={running} onClick={onClose}>
            {t('SourcemapCancel')}
          </Button>
        }
      >
        <div className={style.stack}>
          <label className={style.uploadField}>
            <span className={style.settingLabel}>{getLabel(formatMessage, 'release')}</span>
            <AutoComplete
              value={release}
              onChange={value => setRelease(value || '')}
              disabled={running}
              options={groups
                .filter(group => group.name && group.name.includes(name))
                .map(group => ({
                  value: group.name,
                  label: group.missing.length ? `${group.name} (${t('SourcemapLack', { count: group.missing.length })})` : group.name
                }))}
            >
              <Input maxLength={64} placeholder="1.2.0" />
            </AutoComplete>
            <span className={style.muted}>{t('SourcemapReleaseTip')}</span>
          </label>
          <Upload.Dragger {...picker(false)} accept=".map,.gz,.json">
            <InboxOutlined className={style.uploadIcon} />
            <div className={style.settingLabel}>{t('SourcemapDrop')}</div>
            <div className={style.muted}>{maxBytes > 0 ? t('SourcemapSourceTip', { size: formatBytes(maxBytes) }) : null}</div>
          </Upload.Dragger>
          <div className={style.uploadFolder}>
            <Upload {...picker(true)}>
              <Button icon={<FolderOpenOutlined />} disabled={running}>
                {t('SourcemapPickFolder')}
              </Button>
            </Upload>
            <span className={style.muted}>{t('SourcemapFolderTip')}</span>
          </div>
          {skipped > 0 ? <div className={style.muted}>{t('SourcemapSkipped', { count: skipped })}</div> : null}
          {items.length ? (
            <ul className={style.uploadList}>
              {items.map(item => {
                const error = getError(item) || item.error;
                const fixes = missing.some(script => isSameScript(item.path, script.file));
                return (
                  <li key={item.key}>
                    <div className={style.uploadMain}>
                      <Input
                        size="small"
                        value={item.path}
                        maxLength={500}
                        status={error ? 'error' : undefined}
                        disabled={running || item.status === 'done'}
                        aria-label={`${getLabel(formatMessage, 'file')} ${item.file.name}`}
                        onChange={event => patch(item.key, { path: event.target.value, status: null, error: null })}
                      />
                      {error ? <div className={style.uploadError}>{error}</div> : null}
                    </div>
                    <span className={style.muted}>{formatBytes(item.file.size)}</span>
                    {item.status ? (
                      <StatusTag type={STATUS_TYPES[item.status]} text={t(`SourcemapStatus_${item.status}`)} />
                    ) : fixes ? (
                      <StatusTag type="success" text={t('SourcemapFixes')} />
                    ) : null}
                    <Button
                      type="text"
                      size="small"
                      icon={<DeleteOutlined />}
                      disabled={running || item.status === 'done'}
                      aria-label={`${t('SourcemapUnpick')} ${item.path}`}
                      onClick={() => setItems(list => list.filter(other => other.key !== item.key))}
                    />
                  </li>
                );
              })}
            </ul>
          ) : null}
          <div className={style.uploadFooter}>
            <Button type="primary" loading={running} disabled={!name || !pending.length || invalid} onClick={upload}>
              {failedCount && !running
                ? t('SourcemapRetry', { count: pending.length })
                : pending.length
                  ? t('SourcemapUploadCount', { count: pending.length })
                  : t('SourcemapUploadOne')}
            </Button>
            <span className={style.muted}>
              {!name
                ? t('SourcemapNeedRelease')
                : items.length && missing.length
                  ? t('SourcemapMatched', { matched, count: missing.length })
                  : t('SourcemapOverwriteTip')}
            </span>
          </div>
        </div>
      </Panel>
    </div>
  );
};

export default SourcemapUploader;
