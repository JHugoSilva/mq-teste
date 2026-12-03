import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ItemListaEntity } from './entities/item-lista.entity.js';
import { HistoricoEntity, TipoEventoHistorico } from './entities/historico.entity.js';
import { AtualizarItemDto } from './dto/atualizar-item.dto.js';
import { InserirItemDto } from './dto/inserir-item.dto.js';
import { SnapshotEntity } from './entities/snapshot.entity.js';

@Injectable()
export class ListaService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(ItemListaEntity)
    private readonly itemListaRepository: Repository<ItemListaEntity>,
    @InjectRepository(HistoricoEntity)
    private readonly historicoRepository: Repository<HistoricoEntity>,
    @InjectRepository(SnapshotEntity)
    private readonly snapshotRepository: Repository<SnapshotEntity>,
  ) { }

  async listarItens() {
    return this.itemListaRepository.find({
      order: { ordem: 'ASC', id: 'ASC' },
    });
  }

  async listarSnapshots() {
    return this.snapshotRepository.find({
      order: { criadoEm: 'DESC', id: 'DESC' },
    });
  }

  async listarHistorico() {
    return this.historicoRepository.find({
      order: { id: 'DESC' },
    });
  }

  async adicionarItem(dto: InserirItemDto) {
    const tituloLimpo = dto.titulo.trim();

    if (!tituloLimpo) {
      throw new BadRequestException('O título não pode ser vazio.');
    }

    return this.dataSource.transaction(async (manager) => {
      const duplicado = await manager
        .createQueryBuilder(ItemListaEntity, 'item')
        .where('LOWER(TRIM(item.titulo)) = LOWER(:titulo)', { titulo: tituloLimpo })
        .getOne();

      if (duplicado) {
        throw new ConflictException('Já existe um item com esse título.');
      }
      const total = await manager.count(ItemListaEntity);

      const item = manager.create(ItemListaEntity, {
        titulo: tituloLimpo,
        ordem: total + 1,
      }); // Instacia o objeto em memoria validar as regras do ORM

      const salvo = await manager.save(ItemListaEntity, item); //Executa o insert ou update no banco de dados

      await manager.save(
        HistoricoEntity,
        manager.create(HistoricoEntity, {
          tipo: 'CRIACAO' as TipoEventoHistorico,
          mensagem: `Item: "${salvo.titulo}" inserido com sucesso.`,
          ordem: salvo.ordem,
        }),
      );

      return salvo;
    });
  }

  async atualizarItem(id: number, dto: AtualizarItemDto) {
    if (!Number.isInteger(id) || id < 1) {
      throw new BadRequestException('O id deve ser um número inteiro válido.');
    }

    return this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(ItemListaEntity, { where: { id } });
      if (!item) {
        throw new NotFoundException('Item não encontrado.');
      }

      const tituloAnterior = item.titulo;
      const ordemAnterior = item.ordem;
      const logsHistorico: Array<{
        tipo: TipoEventoHistorico;
        mensagem: string;
        ordem: number;
      }> = [];

      let mudouTitulo = false;
      let mudouOrdem = false;

      if (dto.titulo !== undefined) {
        const limpo = dto.titulo.trim();
        if (!limpo) {
          throw new BadRequestException('O título não pode ser vazio.');
        }

        if (limpo !== tituloAnterior) {
          const duplicado = await manager
            .createQueryBuilder(ItemListaEntity, 'item')
            .where('LOWER(TRIM(item.titulo)) = LOWER(:titulo)', { titulo: limpo })
            .andWhere('item.id != :id', { id: item.id })
            .getOne();

          if (duplicado) {
            throw new ConflictException('Já existe um item com esse título.');
          }

          item.titulo = limpo;
          mudouTitulo = true;
          logsHistorico.push({
            tipo: 'EDICAO',
            mensagem: `Editado: "${tituloAnterior}" → "${limpo}"`,
            ordem: item.ordem,
          });
        }
      }

      if (dto.ordem !== undefined) {
        const novaOrdem = Number(dto.ordem);
        if (!Number.isInteger(novaOrdem) || novaOrdem < 1) {
          throw new BadRequestException(
            'A ordem deve ser um número inteiro maior que 0.',
          );
        }

        const todos = await manager.find(ItemListaEntity, {
          order: { ordem: 'ASC', id: 'ASC' },
        });

        const indiceAtual = todos.findIndex((i) => i.id === item.id);
        if (indiceAtual !== -1) {
          const indiceDestino = Math.min(novaOrdem - 1, todos.length - 1);

          if (indiceDestino !== indiceAtual) {
            const [itemMovido] = todos.splice(indiceAtual, 1);
            todos.splice(indiceDestino, 0, itemMovido);

            todos.forEach((entry, index) => {
              entry.ordem = index + 1;
              if (entry.id === item.id) {
                item.ordem = entry.ordem;
              }
            });

            await manager.save(ItemListaEntity, todos);
            mudouOrdem = true;
            logsHistorico.push({
              tipo: 'REORDENACAO',
              mensagem: `Item "${item.titulo}" movido da posição ${ordemAnterior} para ${item.ordem}.`,
              ordem: item.ordem,
            });
          }
        }
      }

      const salvo = mudouTitulo && !mudouOrdem
        ? await manager.save(ItemListaEntity, item)
        : (await manager.findOne(ItemListaEntity, { where: { id: item.id } })) ?? item;

      if (logsHistorico.length > 0) {
        const entidadesHistorico = manager.create(
          HistoricoEntity,
          logsHistorico.map((entry) => ({
            ...entry,
            ordem: salvo.ordem,
          })),
        );
        await manager.save(HistoricoEntity, entidadesHistorico);
      }

      return salvo;
    });
  }

  async remover(id: number) {
    const idNumerico = Number(id);
    if (!Number.isInteger(idNumerico) || idNumerico < 1) {
      throw new BadRequestException('O id deve ser um número inteiro válido.');
    }

    return this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(ItemListaEntity, {
        where: { id: idNumerico },
      });

      if (!item) {
        throw new NotFoundException('Item não encontrado.');
      }

      const tituloRemovido = item.titulo;
      const ordemRemovida = item.ordem;

      await manager.remove(ItemListaEntity, item);

      const restantes = await manager.find(ItemListaEntity, {
        order: { ordem: 'ASC', id: 'ASC' },
      });

      if (restantes.length > 0) {
        restantes.forEach((entry, index) => {
          entry.ordem = index + 1;
        });
        await manager.save(ItemListaEntity, restantes);
      }

      await manager.save(
        HistoricoEntity,
        manager.create(HistoricoEntity, {
          tipo: 'REMOCAO' as TipoEventoHistorico,
          mensagem: `Removido: "${tituloRemovido}"`,
          ordem: ordemRemovida,
        }),
      );

      return {
        removido: true,
        id: idNumerico,
        titulo: tituloRemovido,
      };
    });
  }

  async criarSnapshot(nome?: string) {
    const nomeLimpo = nome?.trim();
    const snapshotNome =
      nomeLimpo ||
      `Snapshot ${new Date().toLocaleString('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
      })}`;

    return this.dataSource.transaction(async (manager) => {
      const itens = await manager.find(ItemListaEntity, {
        order: { ordem: 'ASC', id: 'ASC' },
      });

      const snapshot = manager.create(SnapshotEntity, {
        nome: snapshotNome,
        itens: itens.map((item) => ({
          id: item.id,
          titulo: item.titulo,
          ordem: item.ordem,
        })),
      });

      const snapshotSalvo = await manager.save(SnapshotEntity, snapshot);

      await manager.save(
        HistoricoEntity,
        manager.create(HistoricoEntity, {
          tipo: 'SNAPSHOT' as TipoEventoHistorico,
          mensagem: `Snapshot criado: "${snapshotSalvo.nome}" (${itens.length} ${itens.length === 1 ? 'item' : 'itens'
            })`,
          ordem: 0,
        }),
      );

      return snapshotSalvo;
    });
  }

  async restaurarSnapshot(id: number) {

    if (!Number.isInteger(id) || id < 1) {
      throw new BadRequestException('O id deve ser um número inteiro válido.');
    }

    return this.dataSource.transaction(async (manager) => {
      const snap = await manager.findOne(SnapshotEntity, { where: { id } });
      if (!snap) {
        throw new NotFoundException(`Snapshot #${id} não encontrado.`);
      }

      const itensSnapshot = Array.isArray(snap.itens) ? snap.itens : [];
      await manager.clear(ItemListaEntity);

      const novosItens = itensSnapshot.map((item, index) =>
        manager.create(ItemListaEntity, {
          titulo: item.titulo,
          ordem: item.ordem ?? index + 1,
        }),
      );

      if (novosItens.length > 0) {
        await manager.save(ItemListaEntity, novosItens);
      }

      await manager.save(
        HistoricoEntity,
        manager.create(HistoricoEntity, {
          tipo: 'RESTAURACAO' as TipoEventoHistorico,
          mensagem: `Lista restaurada do snapshot "${snap.nome}"`,
          ordem: 0,
        }),
      );

      return manager.find(ItemListaEntity, {
        order: { ordem: 'ASC', id: 'ASC' },
      });
    });
  }

  async excluirSnapshot(id: number) {
    if (!Number.isInteger(id) || id < 1) {
      throw new BadRequestException('O id deve ser um número inteiro válido.');
    }
    return this.dataSource.transaction(async (manager) => {
      const snap = await manager.findOne(SnapshotEntity, { where: { id } });
      if (!snap) {
        throw new NotFoundException(`Snapshot #${id} não encontrado.`);
      }
      await manager.remove(SnapshotEntity, snap);
      const totalSnapshots = await manager.count(SnapshotEntity);

      await manager.save(
        HistoricoEntity,
        manager.create(HistoricoEntity, {
          tipo: 'REMOCAO' as TipoEventoHistorico,
          mensagem: `Snapshot excluído: "${snap.nome}"`,
          ordem: totalSnapshots + 1,
        }),
      );

      return { deleted: true, id };
    });
  }
}