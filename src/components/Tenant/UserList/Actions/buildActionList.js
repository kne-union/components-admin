import Edit from './Edit';
import SetStatus from './SetStatus';
import Invite from './Invite';
import Remove from './Remove';
import ResetMfa from './ResetMfa';
import BindThirdLogin from './BindThirdLogin';
import { listRemovableThirdLoginBindings } from '../listThirdLoginBindings';

/**
 * 生成租户用户操作列的动作数组（纯函数，不做渲染）
 * table-view 的 options 渲染器只接受动作数组 / { list }，列配置必须返回数组
 */
const buildActionList = ({ formatMessage, apis, data, className, ...props }) => {
  const removableBindings = listRemovableThirdLoginBindings(data?.options, data?.syncSource);
  const canThirdLogin = apis.thirdLoginBindToken && apis.thirdLoginConfig;
  // className 须落到每个按钮：options 渲染器会把 options-btn 透传到列配置这一层
  const itemProps = {
    ...props,
    ...(className ? { className } : {}),
    apis,
    data
  };

  return [
    {
      ...itemProps,
      children: formatMessage({ id: 'EditUser' }),
      hidden: !apis.save,
      buttonComponent: Edit
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'InviteUser' }),
      buttonComponent: Invite,
      // 无邀请接口（无权限 / 托管租户）时不展示，避免点击后请求空地址
      hidden: data?.userId || !apis.inviteToken
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'ResetMfa' }),
      buttonComponent: ResetMfa,
      // 租户 MFA 开启且用户已绑定账号时才展示；重置的是账号级租户 MFA 通过态
      hidden: !apis.resetMfa || !data?.userId,
      message: formatMessage({ id: 'ResetMfaConfirm' }),
      isDelete: false
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'ThirdLoginBind' }),
      buttonComponent: BindThirdLogin,
      mode: 'bind',
      hidden: !canThirdLogin
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'ThirdLoginUnbind' }),
      buttonComponent: BindThirdLogin,
      mode: 'unbind',
      hidden: !canThirdLogin || !apis.thirdLoginUnbind || removableBindings.length === 0
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'Open' }),
      buttonComponent: SetStatus,
      hidden: data?.status === 'open' || !apis.save
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'Close' }),
      buttonComponent: SetStatus,
      hidden: data?.status === 'closed' || !apis.save,
      message: formatMessage({ id: 'CloseTenantUserConfirm' }),
      isDelete: false
    },
    {
      ...itemProps,
      children: formatMessage({ id: 'Delete' }),
      buttonComponent: Remove,
      hidden: !apis.delete,
      message: formatMessage({ id: 'DeleteUserConfirm' })
    }
  ];
};

export default buildActionList;
