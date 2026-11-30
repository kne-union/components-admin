import { createWithRemoteLoader } from '@kne/remote-loader';
import { useIntl } from '@kne/react-intl';
import withLocale from './withLocale';

/**
 * 将字段描述渲染为 FormInfo 列表，供 BizUnit getFormInner / formModal children 使用。
 * fields: [{ name, label, required, json, renderType, options, allowClear, placeholder, tips, block }]
 * renderType: input(default) | number | textarea | code（JSONEditor）| select | selectMultiple | tags | switch
 * json: true 时校验为合法 JSON（空值放行），提交侧可直接 JSON.parse
 */
const FormFields = createWithRemoteLoader({
  modules: ['components-core:FormInfo', 'components-thirdparty:JSONEditor']
})(
  withLocale(({ remoteModules, fields = [], column = 1 }) => {
    const [FormInfo, JSONEditor] = remoteModules;
    const { formatMessage } = useIntl();
    const { Input, InputNumber, TextArea, Select, Switch } = FormInfo.fields;

    const checkJson = value => {
      if (value == null || String(value).trim() === '') return { result: true };
      try {
        JSON.parse(value);
        return { result: true };
      } catch (e) {
        return { result: false, errMsg: formatMessage({ id: 'InvalidJson' }) };
      }
    };

    const list = fields.filter(Boolean).map(field => {
      const common = {
        name: field.name,
        label: field.label,
        rule: [field.required && 'REQ', field.json && 'JSON', field.rule].filter(Boolean).join(' '),
        placeholder: field.placeholder,
        tips: field.tips,
        disabled: field.disabled,
        block: field.block
      };
      switch (field.renderType) {
        case 'number':
          return <InputNumber key={field.name} {...common} min={field.min} max={field.max} step={field.step} />;
        case 'textarea':
          return <TextArea key={field.name} {...common} autoSize={{ minRows: 2, maxRows: 8 }} />;
        case 'code':
          return <JSONEditor key={field.name} {...common} />;
        case 'select':
          return <Select key={field.name} {...common} allowClear={field.allowClear} options={field.options || []} />;
        case 'selectMultiple':
          return <Select key={field.name} {...common} mode="multiple" options={field.options || []} />;
        case 'tags':
          return <Select key={field.name} {...common} mode="tags" tokenSeparators={[',', '，', ' ']} options={field.options || []} />;
        case 'switch':
          return <Switch key={field.name} {...common} />;
        default:
          return <Input key={field.name} {...common} />;
      }
    });

    return <FormInfo column={column} rules={{ JSON: checkJson }} list={list} />;
  })
);

export default FormFields;
