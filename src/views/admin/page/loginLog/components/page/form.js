export default function() {
    return {
        items: [
            {
                label: () => '搜索内容',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '请输入用户名、IP、来源等关键词',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}
