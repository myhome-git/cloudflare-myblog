export default function() {
    return {
        items: [
            {
                label: () => '搜索标题',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按标题明文模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}