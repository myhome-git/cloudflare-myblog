export default function() {
    return {
        items: [
            {
                label: () => '搜索文件',
                prop: 'searchText',
                type: 'input',
                options: {
                    placeholder: '按展示名或原始文件名模糊查询',
                    allowClear: true,
                    pressEnter: true
                }
            }
        ]
    }
}