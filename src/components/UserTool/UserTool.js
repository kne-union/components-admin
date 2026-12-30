import { createWithRemoteLoader } from '@kne/remote-loader';
import { Divider, List, Dropdown, Space, Flex, App } from 'antd';
import { useLogout } from '@components/Account';
import style from './style.module.scss';
import withLocale from './withLocale';
import { useIntl } from '@kne/react-intl';
import classnames from 'classnames';
import { useState } from 'react';
import { useMobilePopupMount } from '@kne/responsive-utils';
import ProfileFormInner from './ProfileFormInner';
import { buildTenantProfilePayload, resolveProfileTarget } from './openProfileEditor';

const UserTool = createWithRemoteLoader({
  modules: [
    'components-core:Image',
    'components-core:Icon',
    'components-core:Global@usePreset',
    'components-core:Global@useGlobalContext',
    'components-core:Modal',
    'components-core:FormInfo@useFormModal'
  ]
})(
  withLocale(({ remoteModules, avatar, name, email, storeKeys = { token: 'X-User-Token' }, domain, list, children = null, showProfile = true }) => {
    const [Image, Icon, usePreset, useGlobalContext, Modal, useFormModal] = remoteModules;
    const { oidc: oidcClient, apis, ajax } = usePreset();
    const { global } = useGlobalContext('userInfo');
    const formModal = useFormModal();
    const { message } = App.useApp();
    const logout = useLogout({ storeKeys, domain, oidcClient });
    const { formatMessage } = useIntl();
    const [open, setOpen] = useState(false);
    const { isMobile, getPopupContainer, fixedModeClass, anchorRef } = useMobilePopupMount();

    const closePanel = () => setOpen(false);

    const openProfile = () => {
      closePanel();
      const target = resolveProfileTarget(global, { avatar, name });
      const nicknameDisabled = target.kind === 'tenant';
      const modalApi = formModal({
        title: formatMessage({ id: 'UserToolEditProfile' }),
        size: 'small',
        formProps: {
          data: target.data,
          onSubmit: async data => {
            const payload =
              target.kind === 'tenant'
                ? buildTenantProfilePayload(target.tenantUser, data)
                : {
                    nickname: data.nickname,
                    avatar: data.avatar || null
                  };
            const api = target.kind === 'tenant' ? apis.tenant.userSave : apis.user.saveUserInfo;
            const { data: resData } = await ajax(
              Object.assign({}, api, {
                data: payload
              })
            );
            if (resData.code !== 0) {
              return;
            }
            message.success(formatMessage({ id: 'UserToolSaveSuccess' }));
            global?.reload && global.reload();
            modalApi.close();
          }
        },
        children: <ProfileFormInner nicknameRequired={target.kind === 'tenant'} nicknameDisabled={nicknameDisabled} />
      });
    };

    const profileItem = showProfile ? (
      <List.Item className={style['options-list-item']} onClick={openProfile}>
        <Flex gap={8} flex={1}>
          <Icon type="icon-gerenziliao" />
          <span>{formatMessage({ id: 'UserToolProfile' })}</span>
        </Flex>
      </List.Item>
    ) : null;

    const panelContent = (
      <Space direction={'vertical'} className={style['content']}>
        <Space
          className={classnames(style['info'], showProfile && style['info-action'])}
          role={showProfile ? 'button' : undefined}
          tabIndex={showProfile ? 0 : undefined}
          aria-label={showProfile ? formatMessage({ id: 'UserToolEditProfile' }) : undefined}
          onClick={showProfile ? openProfile : undefined}
          onKeyDown={
            showProfile
              ? event => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openProfile();
                  }
                }
              : undefined
          }
        >
          <Image.Avatar id={avatar} size={48} />
          <div>
            <div className={style['line']}>{name || formatMessage({ id: 'UserToolUnnamed' })}</div>
            <div className={style['line']}>{email || '-'}</div>
          </div>
        </Space>
        <Divider className={style['divider']} />
        {children}
        <List className={style['options-list']}>
          {profileItem}
          {list &&
            list.length > 0 &&
            list.map((item, index) => {
              return (
                <List.Item
                  key={index}
                  className={style['options-list-item']}
                  onClick={() => {
                    closePanel();
                    item.onClick && item.onClick();
                  }}
                >
                  <Flex gap={8} flex={1}>
                    {item.iconType && <Icon type={item.iconType} />}
                    <Flex flex={1}>{item.label}</Flex>
                  </Flex>
                </List.Item>
              );
            })}
          <List.Item
            className={style['options-list-item']}
            onClick={() => {
              closePanel();
              logout();
            }}
          >
            <Flex gap={8} flex={1}>
              <Icon type="icon-tuichudenglu" />
              <span>{formatMessage({ id: 'UserToolLogout' })}</span>
            </Flex>
          </List.Item>
        </List>
      </Space>
    );

    const trigger = (
      <div
        ref={anchorRef}
        className={classnames(style['user-tool'], {
          [style['is-mobile']]: isMobile
        })}
        onClick={
          isMobile
            ? e => {
                e.stopPropagation();
                setOpen(true);
              }
            : undefined
        }
      >
        <Space>
          <Image.Avatar id={avatar} size={32} />
          {!isMobile && (
            <div className={classnames(style['user-name'], 'user-tool-username')}>{name || formatMessage({ id: 'UserToolUnnamed' })}</div>
          )}
          {!isMobile && <Icon className={style['icon']} type="triangle-down" size={12} />}
        </Space>
      </div>
    );

    if (isMobile) {
      return (
        <>
          {trigger}
          <Modal
            open={open}
            onClose={closePanel}
            footer={null}
            centered
            width={320}
            title={null}
            closable
            noPadding
            mobileFullscreen={false}
            destroyOnHidden
            getContainer={getPopupContainer}
            className={classnames(style['mobile-modal'], fixedModeClass)}
            classNames={{
              body: style['mobile-modal-body']
            }}
          >
            {panelContent}
          </Modal>
        </>
      );
    }

    return (
      <Dropdown
        trigger={['click']}
        open={open}
        onOpenChange={setOpen}
        rootClassName={style['overlay']}
        popupRender={() => panelContent}
        arrow={false}
        transitionName={'ant-slide-up'}
      >
        {trigger}
      </Dropdown>
    );
  })
);

export default UserTool;
