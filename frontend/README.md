# Minha lista — Next.js

Exportação independente do layout atual, com Next.js App Router, React, TypeScript e Tailwind CSS 4.

## Executar

Requer Node.js 20.9 ou superior e Bun.

```sh
bun install
bun run dev
```

Abra http://localhost:3000.

```sh
bun run test
bun run build
bun run start
```

## Incluído

- Mesmo layout em português, adaptado para telas pequenas.
- Adicionar, remover, editar e reordenar elementos.
- Histórico, criação e exclusão de snapshots e restauração.
- Escolha, confirmação e cancelamento no painel de restauração.
- Testes das operações da lista e snapshots.

## Limitações preservadas

Os dados ficam na memória da página: recarregar reinicia lista, histórico e snapshots. Não há conexão com o Lovable Cloud nem credenciais incluídas.

O rastreamento exclusivo da prévia do Lovable não funciona fora dela. `src/lib/analytics.ts` emite o evento de navegador `lista:analytics`, com `detail.event` e `detail.properties`. Para enviar registros a um serviço real, conecte esse adaptador ao serviço escolhido. Os três nomes de evento de restauração foram preservados. O botão direto de restaurar de cada snapshot continua sem confirmação e sem evento, como na tela original.
