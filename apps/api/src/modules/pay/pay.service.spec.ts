import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CramiPackageEntity } from '../crami/cramiPackage.entity';
import { GlobalConfigService } from '../globalConfig/globalConfig.service';
import { OrderEntity } from '../order/order.entity';
import { UserBalanceService } from '../userBalance/userBalance.service';
import { UserService } from '../user/user.service';
import { PayService } from './pay.service';

describe('PayService', () => {
  let service: PayService;
  const orderRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
  };
  const cramiPackageRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PayService,
        {
          provide: getRepositoryToken(CramiPackageEntity),
          useValue: cramiPackageRepository,
        },
        {
          provide: getRepositoryToken(OrderEntity),
          useValue: orderRepository,
        },
        {
          provide: UserBalanceService,
          useValue: {
            addBalanceToOrder: jest.fn(),
          },
        },
        {
          provide: GlobalConfigService,
          useValue: {
            getConfigs: jest.fn(),
          },
        },
        {
          provide: UserService,
          useValue: {
            getOpenIdByUserId: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PayService>(PayService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should be string', () => {
    const params = { val: 123456 };
    const sign = service.sign(params, 'secret');
    expect(sign).toBeDefined();
  });

  it('should be query result', async () => {
    orderRepository.findOne.mockResolvedValue({ orderId: '3' });

    const val = await service.query('3');

    expect(orderRepository.findOne).toHaveBeenCalledWith({ where: { orderId: '3' } });
    expect(val).toEqual({ orderId: '3' });
  });
});
