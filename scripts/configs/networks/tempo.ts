import {ChainId} from '@aave-dao/toolbox';
import {NetworkAddresses} from 'scripts/configs/types';

export const tempoAddresses: NetworkAddresses = {
  name: 'Tempo',
  chainId: ChainId.tempo,
  addresses: {
    TRANSPARENT_PROXY_FACTORY: '0xEB0682d148e874553008730f0686ea89db7DA412',
    // There is no V3 market on Tempo; the provider and ACL manager exist only so the
    // CAPO price adapters have an `IACLManager` to check their admin roles against.
    POOL_ADDRESSES_PROVIDER: {
      value: '0x1847569b129f6f494E9Af445128601B084150834',
      type: 'IPoolAddressesProvider',
    },
    ACL_MANAGER: {value: '0xeD1706A278980ea6d12c2415cA2Fd538351a80F7', type: 'IACLManager'},
    ACL_ADMIN: '0x187AAE17d4931310B3fc75743e7F16Bdc9eD77e9',
    V4_SECURITY_COUNCIL: '0x187AAE17d4931310B3fc75743e7F16Bdc9eD77e9',
    V4_SECURITY_COUNCIL_EXECUTOR: '0x74516924b6385F7F2290c5d8edd809aFeAe88429',
    BUDGET_INCENTIVE_SAFE: '0x66Ac7223048037826e12cef9a848199e31AEFabE',
    TOKENLOGIC_EXECUTION_SAFE: '0x9DE1d45e2786b03498289959203F25b29B4D1193',
    MERKL_DISTRIBUTION_SAFE: '0x89587ebe7cFF64c6527fE2Deccc3521D75763E8D',
  },
};
