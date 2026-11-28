export default function() {
    return {
        items: [
            {
                label: () => '搜索内容',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按日记正文模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}