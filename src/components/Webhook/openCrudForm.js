import FormFields from './FormFields';

/**
 * 统一打开 CRUD 表单弹窗（components-core FormModal 约定）。
 * 编辑时自动带上 data.id；业务码非 0 时保持弹窗打开。
 * @returns modalApi（含 close）
 */
const openCrudForm = ({
  formModal,
  ajax,
  message,
  title,
  api,
  fields,
  data,
  successText,
  onSuccess,
  transformSubmit,
  size = 'small',
  column = 1
}) => {
  const modalApi = formModal({
    title,
    size,
    children: <FormFields fields={fields} column={column} />,
    formProps: {
      data: data || {},
      onSubmit: async formData => {
        let payload;
        try {
          payload = transformSubmit ? transformSubmit(formData, data) : data?.id != null ? Object.assign({}, formData, { id: data.id }) : formData;
        } catch (e) {
          return false;
        }
        const { data: resData } = await ajax(Object.assign({}, api, { data: payload }));
        if (!resData || resData.code !== 0) {
          return false;
        }
        if (successText) {
          message.success(successText);
        }
        onSuccess?.(resData.data, modalApi);
      }
    }
  });
  return modalApi;
};

export default openCrudForm;
