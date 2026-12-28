import '@kne/react-box/dist/index.css'; // personal-card layout
import { createWithRemoteLoader } from '@kne/remote-loader';
import { PersonalCard } from '@kne/react-box';
import { Typography, Tag } from 'antd';
import get from 'lodash/get';
import { useIntl } from '@kne/react-intl';
import withLocale from '../../withLocale';
import getUserOrgDisplayItems from '../getUserOrgDisplayItems';
import buildRolesTitle from '../../Role/buildRolesTitle';
import style from './style.module.scss';
import { getSourceIcon, SOURCE_TAG_CLASS } from '../../constants';
import { formatSyncSourceLabel } from '../../syncSourceLabels';

/** 副标题单行省略，悬停展示完整内容 */
const renderEllipsisTitle = text => {
  if (!text) {
    return undefined;
  }
  return (
    <Typography.Text ellipsis={{ tooltip: text }} className={style.ellipsisTitle}>
      {text}
    </Typography.Text>
  );
};

const buildOrgMoreInfo = data =>
  getUserOrgDisplayItems(data).map(org => ({
    key: `org-${org.id}`,
    label: org.label,
    content: org.showPath ? org.path : org.label
  }));

const buildMoreInfo = (data, { formatMessage }) => {
  const roles = buildRolesTitle(data);
  const roleContent = roles || formatMessage?.({ id: 'DefaultRole' }) || '默认角色';

  const items = [
    {
      key: 'roles',
      label: formatMessage?.({ id: 'UserRole' }) || '角色',
      content: renderEllipsisTitle(roleContent)
    }
  ];

  const orgMoreInfo = buildOrgMoreInfo(data);
  if (orgMoreInfo.length > 1) {
    return items.concat(orgMoreInfo);
  }
  if (orgMoreInfo.length === 1) {
    const org = getUserOrgDisplayItems(data)[0];
    if (org.showPath) {
      return items.concat([
        {
          key: 'org-primary',
          label: formatMessage?.({ id: 'Department' }) || '部门',
          content: renderEllipsisTitle(org.path)
        }
      ]);
    }
    return items.concat(orgMoreInfo);
  }
  return items;
};

const applyPlugins = (moreInfo, data, context) => {
  const enhancer = get(context.plugins, 'tenantAdmin.personalCard');
  if (typeof enhancer === 'function') {
    return enhancer({ moreInfo, data, ...context }) ?? moreInfo;
  }
  return moreInfo;
};

/** 头像字段可能是文件 id 字符串，也可能是 { id }；对象本身不能当 id（会变成 [object Object]） */
const resolveAvatarId = avatar => {
  const asId = value => {
    if (typeof value === 'string' || typeof value === 'number') {
      const text = String(value).trim();
      return text && text !== '[object Object]' ? text : '';
    }
    return '';
  };
  if (avatar == null || avatar === false) {
    return '';
  }
  const direct = asId(avatar);
  if (direct) {
    return direct;
  }
  if (typeof avatar === 'object' && !Array.isArray(avatar)) {
    return asId(avatar.id) || asId(avatar.fileId) || asId(avatar.file_id);
  }
  return '';
};

/** 将用户数据映射为 PersonalCard 属性 */
const buildPersonalCardProps = (data, context = {}) => {
  const { Image, formatMessage, plugins } = context;

  let moreInfo = buildMoreInfo(data, { formatMessage });
  moreInfo = applyPlugins(moreInfo, data, { formatMessage, plugins });

  const sourceTag = data?.syncSource ? (
    <Tag
      className={SOURCE_TAG_CLASS}
      title={data.syncSource}
      icon={getSourceIcon(data.syncSource)}
      color="processing"
      style={{ marginLeft: 6, verticalAlign: 'middle' }}
    >
      {formatSyncSourceLabel(data.syncSource, formatMessage)}
    </Tag>
  ) : null;

  const avatarId = resolveAvatarId(data?.avatar);

  return {
    mode: context.mode || 'horizontal',
    name: data?.name ? (
      <>
        {data.name}
        {sourceTag}
      </>
    ) : (
      data?.name
    ),
    email: data?.email,
    phone: data?.phone,
    description: typeof data?.description === 'string' && data.description.trim() ? data.description.trim() : undefined,
    moreInfo,
    // 用 PersonalCard 传入的像素 size 做宽高占位；100% 在图片未加载时 ant-avatar 会塌成默认尺寸
    avatar: ({ className, size }) => (
      <Image.Avatar className={className} id={avatarId || undefined} size={size || 80} shape="circle" gender={data?.gender || 'M'} />
    )
  };
};

/** 租户用户 PersonalCard（邀请弹窗、加入确认、移动端列表等场景共用） */
const UserPersonalCard = createWithRemoteLoader({
  modules: ['components-core:Image', 'components-core:Global@usePreset']
})(({ remoteModules, data, className, mode = 'horizontal', extra, footer, selected }) => {
  const [Image, usePreset] = remoteModules;
  const { plugins } = usePreset();
  const { formatMessage } = useIntl();

  if (!data) {
    return null;
  }

  return (
    <PersonalCard
      className={className}
      extra={extra}
      footer={footer}
      selected={selected}
      {...buildPersonalCardProps(data, { Image, formatMessage, plugins, mode })}
    />
  );
});

export default withLocale(UserPersonalCard);
export { buildPersonalCardProps };
