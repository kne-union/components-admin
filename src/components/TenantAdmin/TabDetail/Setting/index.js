import { createWithRemoteLoader } from '@kne/remote-loader';
import { useState, useMemo } from 'react';
import { Flex } from 'antd';
import get from 'lodash/get';
import { isManagedTenant } from '@components/Tenant';
import ManagedTenantAlert from '@components/Tenant/ManagedTenantAlert';
import withLocale from '../../withLocale';
import { useIntl } from '@kne/react-intl';
import Args from './Args';
import CustomComponents from './CustomComponents';
import Language from './Language';
import MailSetting from './MailSetting';
import MfaSetting from './MfaSetting';
import style from './style.module.scss';
import '@kne/super-select/dist/index.css';

const builtinContentMap = {
  args: Args,
  customComponents: CustomComponents,
  language: Language,
  mailSetting: MailSetting,
  mfaSetting: MfaSetting
};

const Setting = createWithRemoteLoader({
  modules: ['components-core:Menu', 'components-core:FormInfo', 'components-core:Global@usePreset']
})(
  withLocale(
    ({
      remoteModules,
      tenant,
      reload,
      showLanguageSetting: showLanguageSettingProp,
      languageOptionsApi: languageOptionsApiProp,
      showBuiltinLanguageOptions: showBuiltinLanguageOptionsProp,
      appendSettingMenus: appendSettingMenusProp
    }) => {
      const [Menu, FormInfo, usePreset] = remoteModules;
      const SuperSelectField = FormInfo.fields.SuperSelect.Field || FormInfo.fields.SuperSelect;
      const { plugins } = usePreset();
      const { formatMessage } = useIntl();

      // 默认开启语言设置，并带中英文内置选项（与 telent-coach 等业务用法一致）；可用 props / plugins 关闭
      const showLanguageSetting =
        showLanguageSettingProp !== void 0 ? showLanguageSettingProp : get(plugins, 'admin.tenant.showLanguageSetting', true) !== false;
      const languageOptionsApi = languageOptionsApiProp !== void 0 ? languageOptionsApiProp : get(plugins, 'admin.tenant.languageOptionsApi');
      const showBuiltinLanguageOptions =
        showBuiltinLanguageOptionsProp !== void 0
          ? showBuiltinLanguageOptionsProp
          : get(plugins, 'admin.tenant.showBuiltinLanguageOptions', true) !== false;
      const appendSettingMenus =
        appendSettingMenusProp !== void 0 ? appendSettingMenusProp : get(plugins, 'admin.tenant.appendSettingMenus', []) || [];

      const managed = isManagedTenant(tenant);
      const { menuItems, contentMap } = useMemo(() => {
        const items = [];
        // 托管租户的语言由宿主同步，本地不可改；语言设置放在环境变量上方
        if (showLanguageSetting && !managed) {
          items.push({
            key: 'language',
            label: formatMessage({ id: 'LanguageSetting' })
          });
        }
        items.push(
          {
            key: 'args',
            label: formatMessage({ id: 'EnvironmentVariables' })
          },
          {
            key: 'customComponents',
            label: formatMessage({ id: 'CustomComponents' })
          },
          {
            key: 'mailSetting',
            label: formatMessage({ id: 'MailSetting' })
          },
          {
            key: 'mfaSetting',
            label: formatMessage({ id: 'MfaSetting' })
          }
        );
        const map = Object.assign({}, builtinContentMap);
        (Array.isArray(appendSettingMenus) ? appendSettingMenus : []).forEach(item => {
          if (!item || !item.key || !item.component) {
            return;
          }
          const menuItem = {
            key: item.key,
            label: item.label || item.tab || item.key
          };
          if (Number.isInteger(item.index) && item.index >= 0) {
            items.splice(item.index, 0, menuItem);
          } else {
            items.push(menuItem);
          }
          map[item.key] = item.component;
        });
        return { menuItems: items, contentMap: map };
      }, [formatMessage, showLanguageSetting, managed, appendSettingMenus]);

      const defaultMenuKey = menuItems[0]?.key || 'args';
      const [activeKey, setActiveKey] = useState(defaultMenuKey);
      const resolvedActiveKey = menuItems.some(item => item.key === activeKey) ? activeKey : defaultMenuKey;
      const Content = contentMap[resolvedActiveKey] || Args;
      const selectOptions = useMemo(
        () => menuItems.map(item => ({ value: item.key, label: item.label })),
        [menuItems]
      );
      const selectValue = useMemo(
        () => selectOptions.find(item => item.value === resolvedActiveKey) || { value: resolvedActiveKey, label: resolvedActiveKey },
        [selectOptions, resolvedActiveKey]
      );

      return (
        <Flex className={style['setting']} gap={0}>
          <div className={style['setting-menu']}>
            <Menu currentKey={resolvedActiveKey} onChange={setActiveKey} items={menuItems} />
          </div>
          <div className={style['setting-select']}>
            <SuperSelectField
              single
              allowClear={false}
              value={selectValue}
              options={selectOptions}
              onChange={next => {
                const key = next && typeof next === 'object' ? next.value : next;
                if (key) {
                  setActiveKey(key);
                }
              }}
            />
          </div>
          <div className={style['setting-content']}>
            {managed && <ManagedTenantAlert />}
            <Content
              tenant={tenant}
              reload={reload}
              readOnly={managed}
              languageOptionsApi={languageOptionsApi}
              showBuiltinLanguageOptions={showBuiltinLanguageOptions}
            />
          </div>
        </Flex>
      );
    }
  )
);

export default Setting;
