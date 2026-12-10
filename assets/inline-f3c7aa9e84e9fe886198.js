
function _processform_Ar8Szp(){
	if (BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_Ar8Szp'))
	{
		var obForm = BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_Ar8Szp').form;
		BX.bind(obForm, 'submit', function() {BX.ajax.submitComponentForm(this, 'comp_370cd243e151e3ae40c784ea0cf653bd', true)});
	}
	BX.removeCustomEvent('onAjaxSuccess', _processform_Ar8Szp);
}
if (BX('bxajaxid_370cd243e151e3ae40c784ea0cf653bd_Ar8Szp'))
	_processform_Ar8Szp();
else
	BX.addCustomEvent('onAjaxSuccess', _processform_Ar8Szp);
