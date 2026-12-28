import merge from 'lodash/merge';
import { Tag, Flex } from 'antd';
import { formatSyncSourceLabel } from '../../syncSourceLabels';

export const filterExternalUsers = (selectedRows = []) =>
  (selectedRows || []).filter(row => row.syncSource && row.sourceId);

/**
 * 打开「发送企业微信/钉钉等」消息弹窗（供 TablePage batchActions 与按钮复用）。
 */
export const openSendOrgMessage = ({
  formModal,
  FormInfo,
  Editor,
  ajax,
  apis,
  formatMessage,
  message,
  selectedRows,
  onSuccess
}) => {
  const externalUsers = filterExternalUsers(selectedRows);
  if (!externalUsers.length) {
    message.warning(formatMessage({ id: 'SendOrgMessageNoExternal' }));
    return;
  }

  const syncSource = externalUsers[0].syncSource;
  const sourceLabel = formatSyncSourceLabel(syncSource, formatMessage);
  const { TextArea, RadioGroup, Input } = FormInfo.fields;

  formModal({
    title: formatMessage({ id: 'SendOrgMessageTitle' }, { type: sourceLabel }),
    size: 'small',
    formProps: {
      onSubmit: async formData => {
        const { data: resData } = await ajax(
          merge({}, apis.sendOrgMessage, {
            data: {
              userIds: externalUsers.map(u => String(u.id)),
              content: formData.content,
              msgtype: formData.msgtype
            }
          })
        );
        if (resData.code !== 0) {
          return false;
        }
        message.success(formatMessage({ id: 'MessageSentToCount' }, { count: externalUsers.length }));
        onSuccess?.();
      }
    },
    children: (
      <Flex vertical>
        <div style={{ marginBottom: 12 }}>
          <div style={{ marginBottom: 4, color: '#666' }}>
            {formatMessage({ id: 'SendMessageTarget' })}（{externalUsers.length}）
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {externalUsers.map(u => (
              <Tag key={u.id}>{u.name}</Tag>
            ))}
          </div>
        </div>
        <FormInfo
          list={[
            <RadioGroup
              name="msgtype"
              label={formatMessage({ id: 'SendMessageType' })}
              options={[
                {
                  label: formatMessage({ id: 'SendMessageTypeText' }),
                  value: 'text'
                },
                { label: formatMessage({ id: 'SendMessageTypeMarkdown' }), value: 'markdown' }
              ]}
              defaultValue="text"
            />,
            <TextArea
              name="content.content"
              label={formatMessage({ id: 'SendMessageContent' })}
              rule="REQ"
              block
              display={({ formData }) => formData.msgtype === 'text'}
              maxLength={2048}
              showCount
            />,
            <Input name="content.title" label="标题" rule="REQ LEN-0-100" block display={({ formData }) => formData.msgtype === 'markdown'} />,
            <Editor
              name="content.content"
              label={formatMessage({ id: 'SendMessageContent' })}
              rule="REQ"
              block
              isMarkdown
              display={({ formData }) => formData.msgtype === 'markdown'}
            />
          ]}
        />
      </Flex>
    )
  });
};
