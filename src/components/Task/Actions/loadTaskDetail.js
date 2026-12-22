/** 列表不返回 output / error，查看结果与错误详情时按 id 单独查询这一条任务，失败返回 null */
const loadTaskDetail = async ({ apis, ajax, id }) => {
  const { data: resData } = await ajax(Object.assign({}, apis.task.detail, { params: { id } }));
  return resData.code === 0 ? resData.data : null;
};

export default loadTaskDetail;
