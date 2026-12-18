import { GlobalConfigService } from './../globalConfig/globalConfig.service';
import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { SalesUsersEntity } from './salesUsers.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Like, Repository } from 'typeorm';
import { SalesRecordsEntity } from './salesRecords.entity';
import { formatCreateOrUpdateDate, hideString } from '@/common/utils';
import { RecordsQueryDto } from './dto/recordsQuery.dto';
import { UserEntity } from '../user/user.entity';
import Decimal from 'decimal.js';
import { AppForMoneyDto } from './dto/appForMoney.dto';
import { Request } from 'express';
import { SalesOrderEntity } from './salesOrder.entity';
import { drawMoneyOrderDto } from './dto/drawMoneyOrder.dto';
import { AuditOrderDto } from './dto/auditOrder.dto';
import { salesOrderDto } from './dto/salesOrder.dto';
import { SalesUserListDto } from './dto/salesUserList.dto';
import { UpdateUserSalesDto } from './dto/updateUserSales.dto';

@Injectable()
export class SalesService {
  constructor(
    @InjectRepository(SalesUsersEntity)
    private readonly salesUsersEntity: Repository<SalesUsersEntity>,
    @InjectRepository(SalesRecordsEntity)
    private readonly salesRecordsEntity: Repository<SalesRecordsEntity>,
    @InjectRepository(UserEntity)
    private readonly userEntity: Repository<UserEntity>,
    @InjectRepository(SalesOrderEntity)
    private readonly salesOrderEntity: Repository<SalesOrderEntity>,
    private readonly globalConfigService: GlobalConfigService,
  ) {}

  /* 获取个人账户信息 */
  async getMineAccount(req) {
    try {
      const { id: userId } = req.user;
      let u = await this.salesUsersEntity.findOne({ where: { userId } });
      if (!u) {
        const { salesBaseRatio = 10, salesBaseTitle = '新秀分销商' } = await this.globalConfigService.getConfigs([
          'salesBaseRatio',
          'salesBaseTitle',
        ]);
        u = await this.creaetUserBaseSalesInfo({ userId, performanceRatio: Number(salesBaseRatio), salesOutletName: salesBaseTitle });
      }
      const account = formatCreateOrUpdateDate(u);
      const orderCount = await this.salesRecordsEntity.count({ where: { inviterUserId: userId } });
      const userInfo = (await this.userEntity.findOne({ where: { id: userId } })) || { inviteLinkCount: 0, inviteCode: 'xxxxxxx' };
      const { inviteLinkCount, inviteCode } = userInfo;
      const inviteCount = await this.userEntity.count({ where: { invitedBy: inviteCode } });
      return {
        ...account,
        orderCount,
        inviteCount,
        inviteLinkCount,
      };
    } catch (error) {
      console.log('error: ', error);
    }
  }

  /* 获取我得推介记录 */
  async getMineRecords(req, query: RecordsQueryDto) {
    try {
      const { id: inviterUserId } = req.user;
      const { page, size } = query;
      const [rows, count] = await this.salesRecordsEntity.findAndCount({
        where: { inviterUserId },
        order: { createdAt: 'DESC' },
        skip: (page - 1) * size,
        take: size,
      });
      return {
        rows: formatCreateOrUpdateDate(rows),
        count,
      };
    } catch (error) {
      console.log('error: ', error);
    }
  }

  /* 管理端获取推介记录 */
  async inviteRecords(req, query: RecordsQueryDto) {
    try {
      const { page, size, orderId, orderPrice } = query;
      let where = {};
      orderId && (where = { orderId });
      orderPrice && (where = { orderPrice });
      const [rows, count] = await this.salesRecordsEntity.findAndCount({
        where,
        order: { createdAt: 'DESC' },
        skip: (page - 1) * size,
        take: size,
      });
      const userIds = [];
      rows.map((item) => {
        userIds.push(item.inviterUserId);
        userIds.push(item.inviteeUserId);
      });
      const userInfo = await this.userEntity.find({ where: { id: In(userIds) } });
      rows.forEach((item: any) => {
        const inviterUser = userInfo.find((u) => u.id === item.inviterUserId);
        const inviteeUser = userInfo.find((u) => u.id === item.inviteeUserId);
        const { username, email, avatar } = userInfo.find((u) => u.id === item.inviterUserId);
        item.inviterUsername = inviterUser?.username;
        item.inviterEmail = inviterUser?.email;
        item.inviterAvatar = inviterUser?.avatar;
        item.inviteeUsername = inviteeUser?.username;
        item.inviteeEmail = inviteeUser?.email;
        item.inviteeAvatar = inviteeUser?.avatar;
      });
      if (req.user.role !== 'super') {
        rows.forEach((item: any) => {
          item.inviterEmail = item.inviterEmail ? hideString(item.inviterEmail) : '';
          item.inviteeEmail = item.inviteeEmail ? hideString(item.inviteeEmail) : '';
        });
      }
      return {
        rows: formatCreateOrUpdateDate(rows),
        count,
      };
    } catch (error) {
      console.log('error: ', error);
    }
  }

  /* 创建一个基础的邀人人账户 */
  async creaetUserBaseSalesInfo(salesInfo) {
    const { userId, performanceRatio, salesOutletName } = salesInfo;
    return this.salesUsersEntity.manager.transaction(async manager => {
      const owner = await manager.findOne(UserEntity, { where: { id: userId }, select: { id: true }, lock: { mode: 'pessimistic_write' } });
      if (!owner) throw new HttpException('用户不存在', HttpStatus.BAD_REQUEST);
      return await manager.findOne(SalesUsersEntity, { where: { userId } }) || manager.save(SalesUsersEntity, { userId, performanceRatio, salesOutletName });
    });
  }

  /* 变更账户信息 */
  async changeUserBaseSalesInfo(salesInfo) {
    return await this.salesUsersEntity.save(salesInfo);
  }

  /* 提交提现申请 */
  async appForMoney(req: Request, body: AppForMoneyDto) {
    const { id: userId } = req.user;
    const { withdrawalAmount, withdrawalChannels, contactInformation, remark } = body;
    const salesAllowDrawMoney = (await this.globalConfigService.getConfigs(['salesAllowDrawMoney'])) || 10;
    if (typeof withdrawalAmount !== 'number' || withdrawalAmount <= 0) {
      throw new HttpException('提现金额必须为数字且大于0', HttpStatus.BAD_REQUEST);
    }
    if (Number(withdrawalAmount) < Number(salesAllowDrawMoney)) {
      throw new HttpException(`提现金额最低必须为${salesAllowDrawMoney}元`, HttpStatus.BAD_REQUEST);
    }

    if (!Number.isFinite(withdrawalAmount) || !new Decimal(withdrawalAmount).isPositive() || new Decimal(withdrawalAmount).decimalPlaces() > 2) {
      throw new HttpException('提现金额最多保留两位小数', HttpStatus.BAD_REQUEST);
    }
    await this.salesUsersEntity.manager.transaction(async manager => {
      const account = await manager.findOne(SalesUsersEntity, { where: { userId }, lock: { mode: 'pessimistic_write' } });
      if (!account || new Decimal(account.distributionBalance).lt(withdrawalAmount)) {
        throw new HttpException('提现金额不足', HttpStatus.BAD_REQUEST);
      }
      await manager.update(SalesUsersEntity, account.id, {
        distributionBalance: new Decimal(account.distributionBalance).minus(withdrawalAmount).toNumber(),
        drawMoneyIn: new Decimal(account.drawMoneyIn).plus(withdrawalAmount).toNumber(),
      });
      await manager.save(SalesOrderEntity, { userId, withdrawalAmount, orderStatus: 0, auditStatus: 0, withdrawalChannels, contactInformation, remark });
    });
  }

  /* 获取我的工单 */
  async drawMoneyOrder(req: Request, query: drawMoneyOrderDto) {
    const { id: userId } = req.user;
    const { page, size } = query;
    const [rows, count] = await this.salesOrderEntity.findAndCount({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });
    const auditUserIds = rows.map((item) => item.auditUserId);
    const userInfos = await this.userEntity.find({ where: { id: In(auditUserIds) } });
    rows.forEach((item: any) => {
      const curUserInfo = userInfos.find((user) => user.id === item.auditUserId);
      item.auditUserName = curUserInfo ? curUserInfo.username : '';
    });

    return {
      rows: formatCreateOrUpdateDate(rows),
      count,
    };
  }

  /* 管理员获取工单 */
  async salesOrder(req: Request, query: salesOrderDto) {
    const { page, size } = query;
    const where: any = {};
    query.orderStatus !== undefined && query.orderStatus !== '' && (where.orderStatus = query.orderStatus);
    query.withdrawalChannels && (where.withdrawalChannels = query.withdrawalChannels);
    const [rows, count] = await this.salesOrderEntity.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });
    const userIds = rows.map((item) => item.userId);
    const userInfo = await this.userEntity.find({ where: { id: In(userIds) } });
    rows.forEach((item: any) => {
      const curUser = userInfo.find((user) => user.id === item.userId);
      if (curUser) {
        const { username, email, avatar } = curUser;
        item.userInfo = { username, avatar, email: hideString(email) };
      }
    });
    return {
      rows: formatCreateOrUpdateDate(rows),
      count,
    };
  }

  /* 创建工单 */
  async createOrder(orderInfo) {
    try {
      return await this.salesOrderEntity.save(orderInfo);
    } catch (error) {
      console.log('error: ', error);
      throw new HttpException('创建提现工单失败', HttpStatus.BAD_REQUEST);
    }
  }

  /* 审核工单 */
  async auditOrder(req: Request, body: AuditOrderDto) {
    const { id, status } = body;
    if (!Number.isSafeInteger(id) || ![1, -1].includes(status)) throw new HttpException('审核参数错误', HttpStatus.BAD_REQUEST);
    return this.salesOrderEntity.manager.transaction(async manager => {
      const order = await manager.findOne(SalesOrderEntity, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!order || order.orderStatus !== 0) throw new HttpException('工单已处理或不存在', HttpStatus.BAD_REQUEST);
      const account = await manager.findOne(SalesUsersEntity, { where: { userId: order.userId }, lock: { mode: 'pessimistic_write' } });
      if (!account || new Decimal(account.drawMoneyIn).lt(order.withdrawalAmount)) throw new HttpException('冻结额不足，请核对历史工单', HttpStatus.CONFLICT);
      const amount = new Decimal(order.withdrawalAmount);
      const credit = status === 1 ? 'withdrawalAmount' : 'distributionBalance';
      await manager.update(SalesUsersEntity, account.id, {
        drawMoneyIn: new Decimal(account.drawMoneyIn).minus(amount).toNumber(), [credit]: new Decimal(account[credit]).plus(amount).toNumber(),
      });
      await manager.update(SalesOrderEntity, id, { orderStatus: status, auditStatus: status, auditUserId: req.user.id, paymentStatus: status });
      return '审核完成';
    });
  }

  /* 查询用户佣金账户 */
  async salesUserList(req: Request, query: SalesUserListDto) {
    const { page, size, salesOutletName, performanceRatio } = query;
    const where: any = {};
    salesOutletName && (where.salesOutletName = Like(`%${salesOutletName}%`));
    performanceRatio && (where.performanceRatio = performanceRatio);
    const [rows, count] = await this.salesUsersEntity.findAndCount({
      where,
      order: { id: 'DESC' },
      skip: (page - 1) * size,
      take: size,
    });
    const userIds = rows.map((item) => item.userId);
    const userInfos = await this.userEntity.find({ where: { id: In(userIds) } });
    rows.forEach((item: any) => {
      const curUserInfo = userInfos.find((user) => user.id === item.userId);
      item.userInfo = curUserInfo ? curUserInfo : {};
    });
    if (req.user.role !== 'super') {
      rows.forEach((item: any) => {
        item.userInfo.email = item.userInfo?.email ? hideString(item.userInfo?.email) : '';
      });
    }
    return { rows, count };
  }

  /* 修改用户佣金账户 */
  async updateUserSales(req, body: UpdateUserSalesDto) {
    const { performanceRatio, salesOutletName, userId } = body;
    const salesU = await this.salesUsersEntity.findOne({ where: { userId } });
    if (!salesU) {
      throw new HttpException('用户不存在', HttpStatus.BAD_REQUEST);
    }
    const res = await this.salesUsersEntity.update({ userId }, { performanceRatio, salesOutletName });
    if (res.affected > 0) {
      return '修改成功';
    } else {
      throw new HttpException('修改失败', HttpStatus.BAD_REQUEST);
    }
  }
}
