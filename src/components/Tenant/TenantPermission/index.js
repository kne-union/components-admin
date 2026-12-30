import { createWithRemoteLoader } from '@kne/remote-loader';
import useControlValue from '@kne/use-control-value';
import Fetch from '@kne/react-fetch';
import { App, Menu, Checkbox, Flex, Divider, Empty, Button } from 'antd';
import flattenPermissions from './flattenPermissions';
import { useState, useRef, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import get from 'lodash/get';
import merge from 'lodash/merge';
import { useIntl } from '@kne/react-intl';
import { ExclamationCircleFilled } from '@ant-design/icons';
import withLocale from '../withLocale';
import { formatPermissionLabel } from '../permissionLabels';
import style from './style.module.scss';

export const PermissionPanel = createWithRemoteLoader({
  modules: ['components-core:Common@SimpleBar']
})(
  withLocale(({ remoteModules, settings, disabled = false, ...props }) => {
    const [value, onChange] = useControlValue(props);
    const [SimpleBar] = remoteModules;
    const { formatMessage, messages } = useIntl();
    const [currentList, setCurrentList] = useState([0]);
    const allPermission = flattenPermissions(settings).map(({ code }) => code);
    const onCheckedChange = ({ itemCode, checked, parentCodeList }) => {
      onChange(value => {
        if (checked) {
          return value.slice(0).concat(parentCodeList).concat(itemCode);
        } else {
          return value.slice(0).filter(item => item.indexOf(itemCode) !== 0);
        }
      });
    };
    const renderCol = ({
      code = '',
      parentCodeString = '',
      parentCodeList = [],
      modules,
      permissions,
      onActiveChange,
      currentIndex = 0,
      level = 0
    }) => {
      const valueCode = `${parentCodeString ? `${parentCodeString}:` : ''}${code}`;
      const activeIndex = modules && modules.length > 0 ? Math.min(Math.max(currentIndex, 0), modules.length - 1) : 0;
      return (
        <>
          <Flex vertical className={style['permission-panel-col']} key={code || 'root'}>
            {modules && modules.length > 0 && (
              <Menu
                className={style['modules-menu']}
                selectedKeys={modules[activeIndex] ? [modules[activeIndex].code] : []}
                onSelect={({ key }) => {
                  const nextIndex = modules.findIndex(item => item.code === key);
                  if (nextIndex > -1) {
                    onActiveChange(nextIndex, level);
                  }
                }}
                items={modules.map(({ code, name }) => {
                  const itemCode = `${valueCode ? `${valueCode}:` : ''}${code}`;
                  const checked = value.indexOf(itemCode) > -1;
                  const hasAllChildren = allPermission.filter(code => code.indexOf(itemCode) === 0).every(code => value.indexOf(code) > -1);
                  return {
                    key: code,
                    label: (
                      <Flex gap={8} align="center" justify="space-between">
                        <Flex>
                          <Checkbox
                            checked={checked}
                            disabled={disabled}
                            onChange={e =>
                              onCheckedChange({
                                itemCode,
                                checked: e.target.checked,
                                parentCodeList: valueCode ? parentCodeList.concat(valueCode) : parentCodeList
                              })
                            }
                          />
                          <div>{formatPermissionLabel(itemCode, name, formatMessage, messages)}</div>
                        </Flex>
                        {!disabled && !hasAllChildren && (
                          <Button
                            type="link"
                            className="btn-no-padding"
                            onClick={() => {
                              onChange(value => {
                                const currentChildren = allPermission.filter(code => code.indexOf(itemCode) === 0 && value.indexOf(code) === -1);
                                return value.slice(0).concat(currentChildren);
                              });
                            }}
                          >
                            {formatMessage({ id: 'SelectAll' })}
                          </Button>
                        )}
                      </Flex>
                    )
                  };
                })}
              />
            )}
            {modules && modules.length > 0 && permissions && permissions.length > 0 && <Divider />}
            {permissions && permissions.length > 0 && (
              <div className={style['permission-panel']}>
                {permissions.map(item => {
                  const itemCode = `${valueCode ? `${valueCode}:` : ''}${item.code}`;
                  return (
                    <Checkbox
                      key={item.code}
                      checked={value.indexOf(itemCode) > -1}
                      disabled={disabled}
                      onChange={e =>
                        onCheckedChange({
                          itemCode,
                          checked: e.target.checked,
                          parentCodeList: valueCode ? parentCodeList.concat(valueCode) : parentCodeList
                        })
                      }
                    >
                      {formatPermissionLabel(itemCode, item.name, formatMessage, messages)}
                    </Checkbox>
                  );
                })}
              </div>
            )}
          </Flex>
          {modules &&
            modules.length > 0 &&
            renderCol(
              Object.assign({}, get(modules, `[${activeIndex}]`), {
                currentIndex: currentList[level + 1] || 0,
                level: level + 1,
                parentCodeString: valueCode,
                parentCodeList: valueCode ? parentCodeList.concat(valueCode) : [],
                onActiveChange
              })
            )}
          {!(permissions && permissions.length > 0) && !(modules && modules.length > 0) && <Empty className={style['empty']} />}
        </>
      );
    };

    return (
      <SimpleBar className={style['permission-panel-scroller']}>
        <Flex className={style['permission-panel-wrapper']}>
          {renderCol(
            Object.assign({}, settings, {
              currentIndex: currentList[0] || 0,
              onActiveChange: (index, level) => {
                setCurrentList(currentList.slice(0, level).concat(index));
              }
            })
          )}
        </Flex>
      </SimpleBar>
    );
  })
);

const isSameCodes = (a, b) => {
  const left = new Set(a);
  const right = new Set(b);
  return left.size === right.size && [...left].every(code => right.has(code));
};

// 保存会让相关用户重新登录，改动先留在本地，点保存后一次性提交
const TenantPermissionEditor = ({ ajax, apis, permissions, codes, disabled, reload }) => {
  const { formatMessage } = useIntl();
  const { message } = App.useApp();
  const [value, setValue] = useState(codes);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const dirty = !isSameCodes(value, codes);
  const showFooter = !disabled && dirty;
  const editorRef = useRef(null);
  const footerRef = useRef(null);
  const [footerRect, setFooterRect] = useState(null);
  const [footerReserve, setFooterReserve] = useState(0);
  const [overlayBody, setOverlayBody] = useState(null);

  // 页面里 sticky 绑不到滚动祖先，只能 fixed 并跟随编辑区。弹窗关掉 body 滚动后，面板自己吃满剩余高度，操作条仍钉在弹窗底部。
  useLayoutEffect(() => {
    const target = editorRef.current;
    if (!target) {
      return;
    }
    const body = target.closest('.modal-container, .drawer-container') || target.closest('.modal-body, .drawer-body');
    setOverlayBody(body);
    if (body) {
      const previousPosition = body.style.position;
      if (getComputedStyle(body).position === 'static') {
        body.style.position = 'relative';
      }
      return () => {
        body.style.position = previousPosition;
      };
    }
    if (!showFooter) {
      setFooterRect(null);
      return;
    }
    const update = () => {
      const { left, width } = target.getBoundingClientRect();
      setFooterRect({ left, width });
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(target);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [showFooter]);

  useLayoutEffect(() => {
    if (!overlayBody || !showFooter) {
      setFooterReserve(0);
      return;
    }
    const footerEl = footerRef.current;
    const scrollBody = overlayBody.querySelector('.modal-body, .drawer-body') || overlayBody;
    if (!footerEl || !scrollBody) {
      setFooterReserve(0);
      return;
    }
    const update = () => {
      const bodyRect = scrollBody.getBoundingClientRect();
      const nextFooterRect = footerEl.getBoundingClientRect();
      setFooterReserve(Math.max(0, Math.ceil(bodyRect.bottom - nextFooterRect.top + 8)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(footerEl);
    observer.observe(scrollBody);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [overlayBody, showFooter]);

  const footer = showFooter ? (
        <div
          ref={footerRef}
          className={overlayBody ? `${style['footer']} ${style['footer-overlay']}` : style['footer']}
          style={!overlayBody && footerRect ? { left: footerRect.left, width: footerRect.width } : undefined}
        >
          <Flex align="flex-start" gap={8} className={style['footer-tip']}>
            <ExclamationCircleFilled className={style['footer-tip-icon']} />
            <div className={style['footer-tip-text']}>
              <span className={style['footer-tip-title']}>{formatMessage({ id: 'PermissionUnsavedTip' })}</span>
              <span className={style['footer-tip-desc']}>{formatMessage({ id: 'PermissionUnsavedDesc' })}</span>
            </div>
          </Flex>
          <Flex gap={12} className={style['footer-actions']}>
            <Button disabled={saving} onClick={() => setValue(codes)}>
              {formatMessage({ id: 'Cancel' })}
            </Button>
            <Button
              type="primary"
              loading={saving}
              onClick={async () => {
                if (savingRef.current) {
                  return;
                }
                savingRef.current = true;
                setSaving(true);
                try {
                  const { data: resData } = await ajax(merge({}, apis.save, { data: { permissions: [...new Set(value)] } }));
                  if (resData.code !== 0) {
                    return;
                  }
                  message.success(formatMessage({ id: 'SaveSuccess' }));
                  reload();
                } finally {
                  savingRef.current = false;
                  setSaving(false);
                }
              }}
            >
              {formatMessage({ id: 'Save' })}
            </Button>
          </Flex>
        </div>
  ) : null;

  return (
    <Flex vertical className={style['editor']} ref={editorRef} style={overlayBody && footerReserve ? { paddingBottom: footerReserve } : undefined}>
      <PermissionPanel settings={permissions} value={value} disabled={disabled || saving} onChange={setValue} />
      {showFooter && !overlayBody && <div className={style['footer-placeholder']} />}
      {overlayBody && footer ? createPortal(footer, overlayBody) : footer}
    </Flex>
  );
};

const TenantPermission = createWithRemoteLoader({
  modules: ['components-core:Global@usePreset']
})(
  withLocale(({ remoteModules, apis, disabled = false, children }) => {
    const [usePreset] = remoteModules;
    const { ajax } = usePreset();
    const rootRef = useRef(null);
    useLayoutEffect(() => {
      const root = rootRef.current;
      if (root && root.closest('.modal-body, .drawer-body')) {
        root.classList.add(style['tenant-permission-fill']);
      }
    }, []);
    const target = (
      <div ref={rootRef} className={style['tenant-permission']}>
        <Fetch
          {...Object.assign({}, apis.list)}
          render={({ data, reload }) => {
            const { permissions, codes } = data;
            return (
              <TenantPermissionEditor
                key={(codes || []).join(',')}
                ajax={ajax}
                apis={apis}
                permissions={permissions}
                codes={codes || []}
                disabled={disabled}
                reload={reload}
              />
            );
          }}
        />
      </div>
    );

    if (typeof children === 'function') {
      return children({
        children: target
      });
    }

    return target;
  })
);

export default TenantPermission;
