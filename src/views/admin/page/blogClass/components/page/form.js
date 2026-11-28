export default function() {
    return {
        items: [
            {
                label: () => '搜索名称',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按分类名称模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}