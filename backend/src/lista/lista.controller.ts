import { Body, Controller, Delete, Param, ParseIntPipe, Patch, Post, Get } from '@nestjs/common';
import { ListaService } from './lista.service.js';
import { InserirItemDto } from './dto/inserir-item.dto.js';
import { AtualizarItemDto } from './dto/atualizar-item.dto.js';
import { CriarSnapshotDto } from './dto/criar-snapshot.dto.js';
// Testar Tudo e Fazer o Front
@Controller('lista')
export class ListaController {
  constructor(private readonly listaService: ListaService) { }

  @Get()
  listarItens() {
    return this.listaService.listarItens();
  }

  @Post('itens')
  async inserir(@Body() dto: InserirItemDto) {
    return this.listaService.adicionarItem(dto);
  }

  @Patch('itens/:id')
  async atualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AtualizarItemDto,
  ) {
    return this.listaService.atualizarItem(
      id,
      dto,
    );
  }

  @Delete('itens/:id')
  async remover(@Param('id', ParseIntPipe) id: number) {
    return this.listaService.remover(id);
  }

  @Get('snapshots')
  listarSnapshots() {
    return this.listaService.listarSnapshots();
  }

  @Post('snapshots')
  async criarSnapshot(@Body() dto: CriarSnapshotDto) {
    return this.listaService.criarSnapshot(dto?.nome);
  }

  @Post('snapshots/:id/restaurar')
  restaurarSnapshot(@Param('id', ParseIntPipe) id: number) {
    return this.listaService.restaurarSnapshot(id);
  }

  @Delete('snapshots/:id')
  excluirSnapshot(@Param('id', ParseIntPipe) id: number) {
    return this.listaService.excluirSnapshot(id);
  }

  @Get('historico')
  listarHistorico() {
    return this.listaService.listarHistorico();
  }
}